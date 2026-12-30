import type { Steps } from '../../../../render/figures/core/tables';
import { propFiles as files } from '../../../../render/props/imported';
import { ExtraDefs, findDef, propGeometry } from '../../../../render/props';
import { PropDefs } from '../../../../render/props/kit';
import { PLAN_PARTS, kindsOf, loadAllPlans, planOf } from '../../../../render/props/plans';

export { propGeometry };
/** Alle Arten von Requisiten, auch noch nicht geladene */
export const propKinds = (): { id: string; variants: number; extra: boolean }[] => { const own = new Set([...Object.keys(PropDefs), ...PLAN_PARTS.flatMap(kindsOf)]), n = (id: string) => (PropDefs as Record<string, { n: number }>)[id]?.n ?? ExtraDefs[id]?.n ?? 1; return [...[...own].map((id) => ({ id, variants: n(id), extra: false })), ...Object.keys(ExtraDefs).filter((id) => !own.has(id)).map((id) => ({ id, variants: n(id), extra: true }))]; };
export async function fetchPlan(kind: string): Promise<void> { if (planOf(kind) && !(kind in PropDefs)) await loadAllPlans(); if (!findDef(kind)) throw new Error(`Die Requisite „${kind}“ gibt es nicht.`); }
export async function propFiles(kind: string, variant: number, region: string): Promise<void> { const s: Steps = files([{ kind, variant }], region), from = performance.now(); while (!s.next().done) { if (performance.now() - from > 20_000) return; await new Promise((r) => setTimeout(r, 40)); } }
