/** Probe eines Projekts am echten Spiel (src/pack/release/probe). Läuft über Vite, damit alle Register geladen sind. */
import { type Probe, probeSections, spec } from '../../src/pack/release/probe';
import { idOf, shapes, simAppliers } from '../../src/pack/release/rules';
import type { Known, ReadProject } from './plan';

export { spec, type Probe };
const VIEW = import.meta.glob('../../src/pack/view/*.ts');
export function known(): Map<string, Known> {
  const views = new Set(Object.keys(VIEW).map(idOf)), out = new Map<string, Known>(); for (const [id, shape] of shapes) out.set(id, { shape, sides: [...(simAppliers.has(id) ? ['sim' as const] : []), ...(views.has(id) ? ['view' as const] : [])] }); return out;
}
/** Wendet die Regeln an, vergleicht Karten mit dem unveränderten Spiel und nimmt alles wieder zurück. */
export const probe = (p: ReadProject): Probe => probeSections(p.sections);
