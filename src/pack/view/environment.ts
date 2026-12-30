import type { LevelMap, MapSpec } from '../../contracts/sim';
import type { Environment } from '../../render/environment';
import { type Theme, themeOf } from '../../render/environment/theme';
import type { Applier } from '../section';
import { type EnvData, type EnvEdit, envKeys, envOf, shape } from '../shape/environment';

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
/** Licht, Himmel, Nebel und Wetter. Wirkt nur im Bild, nie auf Regeln. */
export default { shape, mount(host) {
  let data: Readonly<EnvData> = shape.empty(), done = ''; const key = (s: MapSpec) => envKeys(s).map((k) => JSON.stringify(data.scenes[k]) ?? '').join('|'), touched = new Set<Theme>();
  const put = (map: LevelMap, spec: MapSpec) => { const t = themeOf(map), e = envOf(data, spec); if (!Object.keys(e).length && !touched.has(t)) return false; touched.add(t); tint(t, e); return true; };
  return {
    set(d, w) { data = d; if (!w) { done = ''; return; } const now = key(w.state.spec); if (now === done) return; done = now; if (put(w.map, w.state.spec)) (host.render as unknown as { env: Environment | null }).env?.retint(); },
    map(map, spec) { put(map, spec); done = key(spec); },
  };
} } satisfies Applier<EnvData>;
