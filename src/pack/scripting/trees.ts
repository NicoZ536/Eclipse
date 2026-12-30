/** Verhaltensbäume laufen als gewöhnliche Bausteine: Jeder Ast wird zu einem `bt_…` (./nodes/baum), der seine Kinder über Leitungen startet und ihr „geklappt“ oder „nicht geklappt“ entgegennimmt. */
import type { ScriptFn, ScriptNode, ScriptWire, Tree, TreeNode } from '../shape/scripts';
import { NODES } from './nodes';

/** Ausgänge, die „nicht geklappt“ bedeuten */ export const FAILS: ReadonlySet<string> = new Set(['no', 'late', 'fail', 'blocked']);
/** Ast, zu dem ein aufgeklappter Baustein gehört; `.!` am Ende steht für den Baustein, den der Ast benutzt */
export const treeNodeOf = (id: string): string => { const own = id.endsWith('.!') ? id.slice(0, -2) : id; return own.slice(own.lastIndexOf('.') + 1); };

export function growTree(t: Tree, fn: (id: string) => ScriptFn | undefined): { nodes: ScriptNode[]; wires: ScriptWire[] } {
  const nodes: ScriptNode[] = [{ id: '@', type: 'bt_root', x: 0, y: 0 }], wires: ScriptWire[] = [], link = (a: string, ap: string, b: string, bp: string) => { wires.push({ a, ap, b, bp }); };
  const outs = (n: TreeNode) => (n.type === 'call' ? (fn(String(n.values?.fn ?? ''))?.out ?? []) : NODES.get(n.type ?? '')?.out ?? []);
  /* Kinder tragen den Weg im Namen: So lässt sich ein ganzer Ast auf einmal abbrechen. */
  const add = (n: TreeNode, up: string, start: string, path: string) => {
    const id = path + n.id, kids = n.kids ?? [], used = `${id}.!`; nodes.push({ id, type: `bt_${n.kind}`, x: 0, y: 0, values: { kids: kids.length, n: n.n ?? (n.kind === 'wait' ? 1 : 0) } });
    link(up, start, id, 'in'); link(id, 'ok', up, 'ok'); link(id, 'no', up, 'no');
    if (n.type && ['do', 'cond', 'guard'].includes(n.kind)) {
      nodes.push({ id: used, type: n.type, x: 0, y: 0, ...(n.values ? { values: n.values } : {}) });
      if (n.kind === 'do') { link(id, 'go', used, 'in'); for (const p of outs(n)) if (p.type === 'flow') link(used, p.id, id, FAILS.has(p.id) ? 'failed' : 'done'); }
      else { const p = outs(n).find((x) => x.type === 'bool') ?? outs(n)[0]; if (p) link(used, p.id, id, 'cond'); }
    }
    kids.forEach((k, i) => add(k, id, `k${i}`, `${id}.`));
  };
  add(t.root, '@', 'start', ''); return { nodes, wires };
}
