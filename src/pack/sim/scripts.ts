import type { World } from '../../sim/World';
import type { Applier, SimHost } from '../section';
import { checkLibrary, checkLinks } from '../scripting/check';
import { applies, forget, furnish, register, runScripts, stateOf } from '../scripting/run';
import { meaning } from '../scripting/plan';
import { addCarry } from '../../sim/world/carry';
import { scriptCarry } from '../scripting/carry';
import { resting } from '../scripting/rest';
import { act, calm, tickRules } from '../scripting/rules';
import { live } from '../scripting/state';
import { adoptFights, folkCarry } from './scene/folk';
import { type Script, type ScriptsData, shape } from '../shape/scripts';

export { checkLinks, listIds, type NodeFinding } from '../scripting/check';

/** Blaupausen des laufenden Spiels: Sie hängen sich an den Schritt jeder Welt, in der eine gilt. Eigene Bausteine und Verhalten zählen immer: Ihre Exemplare entstehen erst im Lauf. */
const hooked = new WeakSet<World>();
function hook(w: World): void {
  furnish(w, live.scripts); if (hooked.has(w) || !live.scripts.some((s) => applies(s, w))) return; hooked.add(w);
  const step = w.step.bind(w), catchUp = w.catchUp.bind(w); w.step = (dt = 1 / 60) => { if (resting(w, stateOf(w), dt)) return; calm(w); step(dt); adoptFights(w); tickRules(w, dt); runScripts(w, live.scripts, dt); };
  /* Eingaben während der Ruhe sind verbraucht, bewirken aber nichts */ w.catchUp = (a, dt) => { if (!stateOf(w).rest) catchUp(a, dt); };
  const command = w.command.bind(w); w.command = (id, c) => { if (c?.cmd !== 'act') command(id, c); else if (w.actor(id)?.kind === 'player') act(w, id, c); };
}
/** Blaupausen aus Karten der Spielregeln (./game); `null` = ein eigenes Spiel, dessen Blaupausen nicht in Eclipse laufen */ let cards: readonly Script[] | null = [];
/** Setzt den gültigen Bestand. Geänderte Blaupausen beginnen neu; bloß verschobene Bausteine und Rahmen stören keinen laufenden Ablauf. */
function put(data: Readonly<ScriptsData>, more: readonly Script[] | null, world: World | null): void {
  const before = live.scripts, was = live.data; live.data = data as ScriptsData; cards = more; live.scripts = more ? (more.length ? [...data.scripts, ...more] : data.scripts) : []; if (!world) return; hook(world);
  for (const s of before) { const now = live.scripts.find((x) => x.id === s.id); if (!now || meaning(now, live.data) !== meaning(s, was)) forget(world, s.id); } furnish(world, live.scripts);
}
export const setRuleCards = (more: readonly Script[] | null, world: World | null): void => { if (JSON.stringify(more) !== JSON.stringify(cards)) put(live.data, more, world); };
const applier: Applier<ScriptsData, SimHost> = {
  shape,
  mount() {
    register(() => live.scripts); addCarry(folkCarry); addCarry(scriptCarry); live.data = { scripts: [] }; live.scripts = []; cards = [];
    return { set: (data, world) => put(data, cards, world), world: hook };
  },
  verify: (data, { registry: r }) => [...data.scripts.flatMap((s) => checkLinks(s, r, data).map((f) => ({ level: f.level, text: `„${s.name}“: ${f.text}` }))), ...checkLibrary(data, r)],
};
export default applier;
export const scriptState = (w: World) => stateOf(w).state;
