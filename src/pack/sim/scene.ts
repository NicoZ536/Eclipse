import type { World } from '../../sim/World';
import type { Applier, SimHost } from '../section';
import { type SceneData, keysOf, shape } from '../shape/scene';
import { placeScene, stageOf } from './scene/place';
import { playScene } from './scene/play';
import { hook, onStep, relay, rework, setStep } from './scene/work';

onStep(playScene);
const touches = (d: Readonly<SceneData>, w: World) => keysOf(w.state.spec).map((k) => JSON.stringify(d.scenes[k]) ?? '').join('|') + JSON.stringify(d.layers);
/** Änderungen an der Karte: Requisiten, Lichter, Tore, Räume und eigene Objekte samt Auslösern und Spawnpunkten */
export default { shape, mount() {
  let data: Readonly<SceneData> = shape.empty(), done = ''; setStep('scene', (map, spec, from) => placeScene(data, map, spec, from));
  return {
    // Nur wenn sich an der laufenden Karte etwas ändert, wird sie neu zusammengesetzt
    set(d, w) { data = d; if (!w) { done = ''; return; } const now = touches(d, w); if (now === done) return; done = now; relay(w); },
    map(map, spec) { if (keysOf(spec).some((k) => data.scenes[k])) rework('scene', map, spec); },
    world(w) { done = touches(data, w); if (stageOf(w.map).things.length) hook(w); },
  };
} } satisfies Applier<SceneData, SimHost>;
