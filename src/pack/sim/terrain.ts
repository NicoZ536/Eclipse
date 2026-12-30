import type { World } from '../../sim/World';
import type { Applier, SimHost } from '../section';
import { keysOf } from '../shape/scene';
import { type TerrainData, fillOf, groundOf, inside, shape } from '../shape/terrain';
import { relay, rework, setStep } from './scene/work';

const touches = (d: Readonly<TerrainData>, w: World) => keysOf(w.state.spec).map((k) => JSON.stringify(d.scenes[k]) ?? '').join('|');
/** Bodenarten, Wasser und feste Zellen; Kollision und Wegfindung lesen dieselben Felder. */
export default { shape, mount() {
  let data: Readonly<TerrainData> = shape.empty(), done = '';
  setStep('terrain', (map, spec, from) => { const list = keysOf(spec).flatMap((k) => Object.entries(data.scenes[k] ?? {})); if (!list.length) return; map.solid = from.solid.slice(); map.fill = from.fill.slice(); map.ground = from.ground.slice(); for (const [k, v] of list) { const c = k.indexOf(','), x = Number(k.slice(0, c)), z = Number(k.slice(c + 1)); if (!inside(map, x, z)) continue; const i = z * map.w + x, f = fillOf(v); map.ground[i] = groundOf(v); map.fill[i] = f; map.solid[i] = f ? 1 : 0; } });
  return {
    set(d, w) { data = d; if (!w) { done = ''; return; } const now = touches(d, w); if (now === done) return; done = now; relay(w); },
    map(map, spec) { if (keysOf(spec).some((k) => data.scenes[k])) rework('terrain', map, spec); }, world(w) { done = touches(data, w); },
  };
} } satisfies Applier<TerrainData, SimHost>;
