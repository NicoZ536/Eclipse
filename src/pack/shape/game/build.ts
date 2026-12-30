import type { Owner, Script, ScriptValue } from '../scripts';

/** Verweis auf den Ausgang eines Bausteins, der an einen Eingang gelegt wird */ export interface Out { node: string; port: string }
type Given = Record<string, ScriptValue | Out>;
const isOut = (v: ScriptValue | Out): v is Out => typeof v === 'object';
/** Spaltenabstand: Der breiteste Baustein misst 328, dazu Platz für die Leitungen */ const COLUMN = 360;
/** Schreibt eine Blaupause Baustein für Baustein, gleich ordentlich aufgereiht. Karten und Vorlagen entstehen so; der Benutzer kann jede davon aufklappen und übernehmen. */
export class Builder {
  readonly script: Script; private row = 0;
  constructor(id: string, name: string, owner: Owner) { this.script = { id, name, on: true, scope: {}, owner, nodes: [], wires: [], vars: [], places: [], frames: [] }; }
  node(type: string, given: Given, x: number, y: number): string {
    const id = `n${this.script.nodes.length + 1}`, values: Record<string, ScriptValue> = {}; for (const [k, v] of Object.entries(given)) if (isOut(v)) this.script.wires.push({ a: v.node, ap: v.port, b: id, bp: k }); else values[k] = v;
    this.script.nodes.push({ id, type, x, y, ...(Object.keys(values).length ? { values } : {}) }); return id;
  }
  /** Reiner Wert, gerechnet, wenn ihn jemand braucht */ value(type: string, given: Given = {}, port = 'v'): Out { const k = this.script.nodes.length; return { node: this.node(type, given, 60 + (k % 3) * COLUMN, 700 + Math.floor(k / 3) * 150), port }; }
  /** Beginnt eine Zeile mit einem Ereignis */ on(type: string, given: Given = {}): Chain { const y = 40 + this.row++ * 190; return new Chain(this, this.node(type, given, 40, y), 'out', 40, y); }
}
/** Faden des Ablaufs: `do` hängt hinten an, `port` nimmt einen anderen Ausgang */
export class Chain {
  constructor(private b: Builder, readonly node: string, private out: string, private x: number, private y: number) {}
  do(type: string, given: Given = {}, input = 'in'): Chain { const x = this.x + COLUMN, id = this.b.node(type, given, x, this.y); this.b.script.wires.push({ a: this.node, ap: this.out, b: id, bp: input }); return new Chain(this.b, id, 'out', x, this.y); }
  port(out: string, down = 0): Chain { return new Chain(this.b, this.node, out, this.x, this.y + down); }
  get(port: string): Out { return { node: this.node, port }; }
}
