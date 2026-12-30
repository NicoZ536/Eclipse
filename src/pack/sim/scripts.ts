import type { World } from '../../sim/World';
import type { Applier, SimHost } from '../section';
import { checkLibrary, checkLinks } from '../scripting/check';
import { applies, forget, furnish, register, runScripts, stateOf } from '../scripting/run';
import { meaning } from '../scripting/plan';
import { addCarry } from '../../sim/world/carry';
import { scriptCarry } from '../scripting/carry';
import { resting } from '../scripting/rest';
import { live } from '../scripting/state';
import { type ScriptsData, shape } from '../shape/scripts';

export { checkLinks, listIds, type NodeFinding } from '../scripting/check';

/** Blaupausen des laufenden Spiels: Sie hängen sich an den Schritt jeder Welt, in der eine gilt. Eigene Bausteine und Verhalten zählen immer: Ihre Exemplare entstehen erst im Lauf. */
const hooked = new WeakSet<World>();
function hook(w: World): void {
  furnish(w, live.scripts); if (hooked.has(w) || !live.scripts.some((s) => applies(s, w))) return; hooked.add(w);
  const step = w.step.bind(w), catchUp = w.catchUp.bind(w); w.step = (dt = 1 / 60) => { if (resting(w, stateOf(w), dt)) return; step(dt); runScripts(w, live.scripts, dt); };
  /* Eingaben während der Ruhe sind verbraucht, bewirken aber nichts */ w.catchUp = (a, dt) => { if (!stateOf(w).rest) catchUp(a, dt); };
}
const applier: Applier<ScriptsData, SimHost> = {
  shape,
  mount() {
    register(() => live.scripts); addCarry(scriptCarry); live.data = { scripts: [] }; live.scripts = [];
    return {
      set(data, world) {
        const before = live.data; live.data = data; live.scripts = data.scripts; if (!world) return; hook(world);
        // Geänderte Blaupausen beginnen neu; bloß verschobene Bausteine und Rahmen stören keinen laufenden Ablauf.
        for (const s of before.scripts) { const now = data.scripts.find((x) => x.id === s.id); if (!now || meaning(now, data) !== meaning(s, before)) forget(world, s.id); } furnish(world, live.scripts);
      },
      world: hook,
    };
  },
  verify: (data, { registry: r }) => [...data.scripts.flatMap((s) => checkLinks(s, r, data).map((f) => ({ level: f.level, text: `„${s.name}“: ${f.text}` }))), ...checkLibrary(data, r)],
};
export default applier;
export const scriptState = (w: World) => stateOf(w).state;
