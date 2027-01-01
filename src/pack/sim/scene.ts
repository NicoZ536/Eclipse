import type { World } from '../../sim/World';
import type { Applier, SimHost } from '../section';
import { type SceneData, keysOf, shape } from '../shape/scene';
import { placeScene, stageOf } from './scene/place';
import { claimRooms } from './scene/fights';
import { lively, playScene, sceneCarry, syncWorld } from './scene/play';
import { addCarry } from '../../sim/world/carry';
import { adoptFights, folkCarry } from './scene/folk';
import { blankOrigin } from './scene/blank';
import { bindUses } from './scene/things';
import { hook, onRelay, onStep, relay, rework, setFloor, setStep } from './scene/work';

onStep((w) => { playScene(w); adoptFights(w); }); onRelay(syncWorld);
const touches = (d: Readonly<SceneData>, w: World) => keysOf(w.state.spec).map((k) => JSON.stringify(d.scenes[k]) ?? '').join('|') + JSON.stringify(d.layers);
/** Änderungen an der Karte: Requisiten, Lichter, Tore, Räume und eigene Objekte samt Auslösern und Spawnpunkten */
export default { shape, mount() {
  addCarry(folkCarry); addCarry(sceneCarry);
  let data: Readonly<SceneData> = shape.empty(), done = ''; /* Wer gerade ändert, dessen Stand gilt */ const mine = () => { setStep('scene', (map, spec, from) => placeScene(data, map, spec, from)); setFloor((spec) => { const b = keysOf(spec).map((k) => data.scenes[k]?.blank).find(Boolean); return b && spec.regionId !== 'hub' ? blankOrigin(b) : null; }); }; mine();
  return {
    // Nur wenn sich an der laufenden Karte etwas ändert, wird sie neu zusammengesetzt
    set(d, w) { data = d; if (!w) { done = ''; return; } const now = touches(d, w); if (now === done) return; done = now; mine(); relay(w); },
    map(map, spec) { mine(); if (keysOf(spec).some((k) => data.scenes[k])) rework(map, spec); },
    world(w) { done = touches(data, w); bindUses(w); claimRooms(w); if (lively(stageOf(w.map))) hook(w); },
  };
} } satisfies Applier<SceneData, SimHost>;
