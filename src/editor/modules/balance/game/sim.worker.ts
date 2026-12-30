/** Kampfrechner in einem eigenen Faden: dieselben Regeln wie im Spiel, auf Wunsch mit den Abschnitten des Projekts. */
import '../../../../sim/content';
import '../../../../sim/world/generator';
import { fill } from '../../../../pack/live';
import type { Applier, SimHost } from '../../../../pack/section';
import * as registry from '../../../../sim/registry';
import { World } from '../../../../sim/World';
import { type FightPlan, type FightResult, fight } from './fight';

const APPLIERS = import.meta.glob<{ default: Applier<never, SimHost> }>('../../../../pack/sim/*.ts', { eager: true });
export interface SimJob { id: number; plan: FightPlan; seed: number; /** Abschnitte des Projekts; null = Spiel ohne Änderungen */ sections: Record<string, object> | null }
export type SimAnswer = { id: number; result: FightResult } | { id: number; fault: string };
const port = self as unknown as { onmessage: ((e: MessageEvent<SimJob>) => void) | null; postMessage(m: SimAnswer): void };
let set = ''; const list = Object.values(APPLIERS).map((m) => m.default), faults: string[] = [], pack = fill<SimHost>({ registry }, list.map((a) => [a, a.shape.empty()] as const), (e, id) => faults.push(`Abschnitt „${id}“: ${e instanceof Error ? e.message : e}`));
/** Skripte und Karten gehören nicht in die leere Arena; alles andere gilt. */ const SKIP = new Set(['scripts', 'scene', 'terrain']);
port.onmessage = ({ data: j }) => {
  try {
    const key = JSON.stringify(j.sections); if (key !== set) { set = key; faults.length = 0; for (const a of list) if (!SKIP.has(a.shape.id)) pack.set(a.shape.id, j.sections?.[a.shape.id] ?? a.shape.empty()); } if (faults.length) throw new Error(faults[0]);
    World.born = (w) => { pack.enter(w); pack.enter(null); }; port.postMessage({ id: j.id, result: fight(j.plan, j.seed) });
  } catch (e) { port.postMessage({ id: j.id, fault: e instanceof Error ? e.message : String(e) }); }
};
