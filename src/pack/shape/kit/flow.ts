import { type ScriptNode, type ScriptValue, type ScriptVar, type ScriptWire, checkScript } from '../scripts';

/** Ablauf einer Fähigkeit, einer Wirkung oder eines Zustands: dieselben Bausteine und Leitungen wie in einem visuellen Skript, ohne Orte und Geltungsbereich. */
export interface Flow { nodes: ScriptNode[]; wires: ScriptWire[]; vars: ScriptVar[] }
export const noFlow = (): Flow => ({ nodes: [], wires: [], vars: [] });
/** Höchstzahl der Bausteine eines Ablaufs */ export const FLOW_NODES = 120;
/** Prüft einen fremden Ablauf nach den Regeln der Skripte. */
export function checkFlow(raw: unknown, name: string): Flow {
  if (raw === undefined || raw === null) return noFlow(); if (typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`„${name}“: Der Ablauf ist unlesbar.`);
  const { nodes, wires, vars } = checkScript({ id: 'ablauf', name: name.slice(0, 80), ...(raw as object), places: [], frames: [], scope: {} }); if (nodes.length > FLOW_NODES) throw new Error(`„${name}“: höchstens ${FLOW_NODES} Bausteine je Ablauf.`);
  return { nodes, wires, vars };
}

/** Reihe von Bausteinen hinter einem Ereignis, wie Vorlagen und Karten sie anlegen: `[art, werte]` der Reihe nach verbunden. */
export type Chain = readonly (readonly [type: string, values?: Record<string, ScriptValue>])[];
export function flowOf(...chains: readonly Chain[]): Flow {
  const f = noFlow(); let n = 0;
  chains.forEach((chain, row) => chain.forEach(([type, values], i) => {
    const id = `b${++n}`; f.nodes.push({ id, type, x: 20 + i * 380, y: 20 + row * 260, ...(values && Object.keys(values).length ? { values: { ...values } } : {}) }); if (i) f.wires.push({ a: `b${n - 1}`, ap: 'out', b: id, bp: 'in' });
  }));
  return f;
}
/** Bausteine hinter einem Ausgang in Reihenfolge der Leitungen; die Karten der Werkbank zeigen genau sie. */
export function after(f: Flow, id: string, port = 'out'): ScriptNode[] { return f.wires.filter((w) => w.a === id && w.ap === port).flatMap((w) => f.nodes.filter((n) => n.id === w.b)); }
