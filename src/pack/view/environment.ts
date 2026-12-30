import type { LevelMap, MapSpec } from '../../contracts/sim';
import type { Environment } from '../../render/environment';
import { type Theme, themeOf } from '../../render/environment/theme';
import type { Applier } from '../section';
import { type EnvData, type EnvEdit, type EnvValue, envKeys, envOf, mix, roomAt, roomField, roomOf, shape } from '../shape/environment';

const first = new Map<Theme, Theme>();
/** Farbwelt des Spiels, bevor jemand eingriff */
export const originalTheme = (map: LevelMap): Theme => first.get(themeOf(map)) ?? themeOf(map);
/** Überträgt die Werte in die Farbwelt; Fehlendes steht wieder wie im Spiel. */
export function tint(t: Theme, e: EnvEdit): void {
  let o = first.get(t); if (!o) first.set(t, (o = structuredClone(t))); for (const k of Object.keys(t)) if (!(k in o)) delete (t as unknown as Record<string, unknown>)[k]; Object.assign(t, structuredClone(o));
  const { hour: _hour, grassLo, grassHi, waterLo, waterHi, ...rest } = e, floors = Object.entries(rest).filter(([k]) => k.startsWith('floor')); for (const [k] of floors) delete rest[k]; Object.assign(t, rest);
  if (grassLo || grassHi) t.grassCol = [String(grassLo ?? o.grassCol[0]), String(grassHi ?? o.grassCol[1])]; if (waterLo || waterHi) t.water = [String(waterLo ?? waterHi), String(waterHi ?? waterLo)];
  for (const [k, v] of floors) { const m = /^floor(\d+)(Lo|Hi)$/.exec(k)!, row = t.ground[Number(m[1])]; if (row) row[m[2] === 'Lo' ? 0 : 1] = String(v); }
}
/** Werte, die in der Farbwelt fehlen dürfen */ const USUAL: EnvEdit = { sunEl: 50, sunAz: 0, shade: 1, shadeSoft: 2.2, mist: 0, wet: 0 };
/** So schnell geht die Stimmung eines Raums ein und aus (je s) */ const PACE = 3.2, /** Rand in m, ehe ein Raum wieder ausblendet */ SLACK = 1.5;
/** Raum, dessen Stimmung der Editor gerade zeigt, auch wenn der Held woanders steht; -1 = der des Helden */ export const roomView: { now: number } = { now: -1 };
const near = (a: EnvValue, b: EnvValue) => (typeof a === 'number' ? Math.abs(a - Number(b)) < 0.004 * Math.max(1, Math.abs(a)) : a === b);
/** Licht, Himmel, Nebel und Wetter. Wirkt nur im Bild, nie auf Regeln. */
export default { shape, mount(host) {
  let data: Readonly<EnvData> = shape.empty(), done = ''; const key = (s: MapSpec) => envKeys(s).map((k) => JSON.stringify(data.scenes[k]) ?? '').join('|'), touched = new Set<Theme>();
  const put = (map: LevelMap, spec: MapSpec, room = false) => { const t = themeOf(map), e = envOf(data, spec); if (!room && !Object.keys(e).length && !touched.has(t)) return false; touched.add(t); tint(t, { ...e, ...shown }); return true; };
  /** Was die Stimmung eines Raums gerade von der Karte abweichen lässt */ let shown: EnvEdit = {}, inside = -1; const env = () => (host.render as unknown as { env: Environment | null }).env;
  host.on('world', () => { shown = {}; inside = -1; roomView.now = -1; });
  host.on('frame', ({ dt }) => {
    if (!data.rooms && !Object.keys(shown).length) return; const w = host.world; if (!w || !env()) return; const { rooms } = w.map, me = w.state.actors.find((a) => a.id === host.app.session?.localId); if (roomView.now >= 0) inside = roomView.now; else if (me) { const q = rooms[inside]; if (!q || Math.hypot(q.x - me.x, q.z - me.z) > q.r + SLACK || roomAt(rooms, me.x, me.z) >= 0) inside = roomAt(rooms, me.x, me.z); }
    const goal = roomOf(data, w.state.spec, rooms, inside) ?? {}, keys = new Set([...Object.keys(shown), ...Object.keys(goal)].filter(roomField)); if (!keys.size) return; const t = originalTheme(w.map) as unknown as Record<string, EnvValue>, own = envOf(data, w.state.spec), usual = (k: string): EnvValue => own[k] ?? t[k] ?? USUAL[k] ?? 0, k = 1 - Math.exp(-dt * PACE); let moved = false;
    for (const q of keys) { const to = goal[q] ?? usual(q), from = shown[q] ?? usual(q); if (near(from, to)) { if (q in goal) { if (shown[q] !== to) { shown[q] = to; moved = true; } } else { delete shown[q]; moved = true; } continue; } const next = mix(from, to, k); shown[q] = next === from ? to : next; moved = true; }
    if (!moved) return; put(w.map, w.state.spec, true); env()?.retint();
  });
  return {
    set(d, w) { data = d; if (!w) { done = ''; return; } const now = key(w.state.spec); if (now === done) return; done = now; if (put(w.map, w.state.spec)) (host.render as unknown as { env: Environment | null }).env?.retint(); },
    map(map, spec) { put(map, spec); done = key(spec); },
  };
} } satisfies Applier<EnvData>;
