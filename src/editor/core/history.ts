import { Bus } from './bus';
import type { Change } from './diff';

/** Der eine geänderte Wert, sofern es nur einer ist */ export const single = (l: readonly Change[]): Step['values'] => (l.length === 1 ? { from: l[0]!.from, to: l[0]!.to } : undefined);
/** Was ein Schritt verändert: `project` dauerhaft im Projekt · `sandbox` nur das laufende Spiel · `store` abgelegte Dokumente */
export type StepKind = 'project' | 'sandbox' | 'store';
/** Ein Schritt im Verlauf. `redo` läuft beim Eintragen nur, wenn `do` ihn ausführt, nicht bei `record`. */
export interface Step {
  label: string; /** Modul, für Filter in der Verlaufsliste */ scope?: string; kind?: StepKind;
  redo(): void | Promise<void>; undo(): void | Promise<void>;
  /** Schritte mit gleichem Schlüssel kurz hintereinander werden einer (Ziehen an einem Regler) */ merge?: string;
  /** Der Schritt gilt nur für die Welt, die beim Eintragen läuft. Läuft eine andere, wird er übergangen, statt dort etwas zu verstellen. */ here?: boolean;
  /** Wert davor und danach, wenn der Schritt genau einen ändert; steht in der Verlaufsliste */ values?: { from: unknown; to: unknown };
}
export interface Entry { id: number; label: string; scope: string; kind?: StepKind; at: number; done: boolean; /** gehört zu einer Welt, die gerade nicht läuft */ away: boolean; /** ließ sich nicht ausführen und wird übergangen */ failed: boolean; values?: { from: unknown; to: unknown } }
interface Kept extends Step { id: number; /** Schritt davor, 0 = Anfang */ parent: number; at: number; /** mit einem zurückgeholten Schritt verschmilzt nichts mehr */ closed?: boolean; failed?: boolean; place?: WeakRef<object>; /** wie übergeben, um ihn wiederzufinden */ given: Step }
type Way = 'undo' | 'redo';
const MERGE_MS = 1200, SIDE_MOST = 300;

/**
 * Rückgängig und Wiederholen für den ganzen Editor. Alle Module schreiben in denselben Verlauf, sonst stimmte die Reihenfolge nicht.
 * Der Verlauf ist ein Baum: Wer etwas zurücknimmt und dann anders weitermacht, verliert den alten Weg nicht, er wartet in `side`.
 */
export class History {
  readonly bus = new Bus<{ change: void }>();
  /** Die Welt, an der Schritte mit `here` hängen */ world: () => object | null = () => null;
  private past: Kept[] = []; private future: Kept[] = []; private side = new Map<number, Kept>(); /** ältester Schritt, vor den es nicht mehr zurückgeht */ private base = 0;
  private next = 1; private busy = false; private group: Step[] | null = null; private queue: Promise<unknown> | null = null;
  /** Solange eine Prüfung oder Wiedergabe das Spiel führt, gehören ihre Eingriffe nicht in den Verlauf des Benutzers. */ quiet = 0;
  constructor(private limit = 500, private now: () => number = Date.now) {}

  get canUndo() { return this.past.length > 0; } get canRedo() { return this.future.length > 0; }
  get entries(): Entry[] { return [...this.past.map((k) => this.entry(k, true)), ...[...this.future].reverse().map((k) => this.entry(k, false))]; }
  /** Wege, die nach einem Rückgängig verlassen wurden, der jüngste zuerst. `goTo` führt auch dorthin. */
  get ways(): Entry[][] {
    const by = new Map<number, Kept[]>();
    for (const k of this.side.values()) { let root = k; while (this.side.has(root.parent)) root = this.side.get(root.parent)!; by.set(root.id, [...(by.get(root.id) ?? []), k]); }
    return [...by.values()].map((l) => l.sort((a, b) => a.id - b.id)).sort((a, b) => b[b.length - 1]!.id - a[a.length - 1]!.id).map((l) => l.map((k) => this.entry(k, false)));
  }
  private entry(k: Kept, done: boolean): Entry { return { id: k.id, label: k.label, scope: k.scope ?? '', kind: k.kind, at: k.at, done, away: this.away(k), failed: !!k.failed, values: k.values }; }
  private away(k: Kept): boolean { return !!k.place && k.place.deref() !== this.world(); }
  private get last(): Kept | undefined { return this.past[this.past.length - 1]; }

  /** Ein Zug an einem Regler wird ein Schritt, gleich wie lange er dauert. */ private drag = false;
  dragging(on: boolean): void { if (on && !this.drag && this.last) this.last.closed = true; this.drag = on; }

  /** Führt den Schritt aus und merkt ihn sich. Scheitert er erst später (Ablage), verschwindet er wieder aus dem Verlauf. */
  do(s: Step): void {
    const r = s.redo() as Promise<void> | undefined; this.record(s);
    if (typeof r?.then === 'function') r.then(undefined, (e) => { this.forget(s); throw e; });
  }
  /** Führt einen Schritt aus, der auf die Ablage wartet, und merkt ihn sich, sobald er gelungen ist. Ein Strg+Z in der Zwischenzeit wartet und trifft genau ihn, nicht den Schritt davor.
   *  Nur für Handlungen des Benutzers, nie aus `redo` oder `undo` heraus: Dort wartete er auf sich selbst. */
  perform(s: Step): Promise<void> { return this.line(async () => { await s.redo(); this.record(s); }); }
  /** Merkt sich einen schon ausgeführten Schritt. Innerhalb einer Gruppe wird er Teil von ihr. */
  record(s: Step): void {
    if (this.busy || (this.quiet && (s.kind === 'sandbox' || s.here))) return; if (this.group) { this.group.push(s); return; }
    const t = this.now(), { last } = this, fresh = !this.future.length; this.leave();
    if (fresh && s.merge && last?.merge === s.merge && !last.closed && (this.drag || t - last.at < MERGE_MS)) { last.redo = s.redo; last.at = t; last.label = s.label; if (last.values && s.values) last.values = { from: last.values.from, to: s.values.to }; }
    else {
      const w = s.here ? this.world() : null; this.past.push({ ...s, given: s, id: this.next++, parent: last?.id ?? this.base, at: t, ...(w ? { place: new WeakRef(w) } : {}) });
      if (this.past.length > this.limit) { this.base = this.past.shift()!.id; this.prune(); }
    }
    this.bus.emit('change', undefined);
  }
  /** Legt den zurückgenommenen Weg beiseite, weil es anders weitergeht. */
  private leave(): void { if (!this.future.length) return; for (const k of this.future) this.side.set(k.id, k); this.future = []; this.prune(); }
  /** Vergisst Wege, zu deren Abzweig es nicht mehr zurückgeht, und die ältesten über der Grenze. */
  private prune(): void {
    for (const k of [...this.side.values()].sort((a, b) => a.id - b.id).slice(0, Math.max(0, this.side.size - SIDE_MOST))) this.side.delete(k.id);
    const line = new Set([this.base, ...this.past.map((k) => k.id), ...this.future.map((k) => k.id)]);
    for (const k of [...this.side.values()].sort((a, b) => a.id - b.id)) if (!line.has(k.parent) && !this.side.has(k.parent)) this.side.delete(k.id);
  }
  private forget(s: Step): void {
    for (const l of [this.past, this.future]) { const i = l.findIndex((k) => k.given === s); if (i < 0) continue; const [gone] = l.splice(i, 1); for (const k of [...this.past, ...this.future, ...this.side.values()]) if (k.parent === gone!.id) k.parent = gone!.parent; }
    this.bus.emit('change', undefined);
  }
  /** Fasst alles, was `work` ändert, zu einem Schritt zusammen. Scheitert es, wird das bereits Geänderte zurückgenommen. */
  batch<T>(label: string, work: () => T, scope?: string): T {
    if (this.group) return work(); const g: Step[] = []; this.group = g; let r: T;
    try { r = work(); } catch (e) { this.group = null; this.busy = true; try { for (const s of [...g].reverse()) void s.undo(); } finally { this.busy = false; } throw e; }
    this.group = null; if (!g.length) return r;
    const kinds = new Set(g.map((s) => s.kind)), kind = kinds.has('project') ? 'project' : kinds.size === 1 ? g[0]!.kind : undefined;
    this.record({ label, scope: scope ?? (new Set(g.map((s) => s.scope)).size === 1 ? g[0]!.scope : undefined), kind, here: g.every((s) => s.here), redo: async () => { for (const s of g) await s.redo(); }, undo: async () => { for (const s of [...g].reverse()) await s.undo(); } }); return r;
  }

  /** Einer nach dem anderen: Wer schnell mehrmals drückt, verliert keinen Schritt. */
  private line<T>(work: () => Promise<T>): Promise<T> { const run = this.queue ? this.queue.then(work, work) : work(), mine: Promise<unknown> = run.catch(() => {}).finally(() => { if (this.queue === mine) this.queue = null; }); this.queue = mine; return run; }
  /** Ein Schritt vor oder zurück; `ran` false = übergangen, null = keiner mehr da */
  private async one(how: Way): Promise<{ label: string; ran: boolean } | null> {
    const from = how === 'undo' ? this.past : this.future, to = how === 'undo' ? this.future : this.past, s = from[from.length - 1]; if (!s) return null;
    if (this.away(s) || s.failed) { from.pop(); s.closed = true; to.push(s); this.bus.emit('change', undefined); return { label: s.label, ran: false }; }
    this.busy = true;
    try { await s[how](); from.pop(); s.closed = true; to.push(s); return { label: s.label, ran: true }; }
    catch (e) { s.failed = true; const why = (e instanceof Error ? e.message : String(e)).replace(/[.\s]*$/, ''); throw new Error(`„${s.label}“ lässt sich nicht ${how === 'undo' ? 'zurücknehmen' : 'wiederholen'}: ${why}. Der nächste Versuch übergeht diesen Schritt.`, { cause: e }); }
    finally { this.busy = false; this.bus.emit('change', undefined); }
  }
  /** Geht bis zum ersten Schritt, der wirklich etwas bewirkt, und nennt ihn. */
  private move(how: Way): Promise<string | null> { return this.line(async () => { for (;;) { const r = await this.one(how); if (!r) return null; if (r.ran) return r.label; } }); }
  undo() { return this.move('undo'); } redo() { return this.move('redo'); }
  /** Geht im Verlauf bis nach diesem Schritt, auch auf einen verlassenen Weg; 0 = ganz an den Anfang. */
  goTo(id: number): Promise<void> {
    return this.line(async () => {
      const chain: Kept[] = []; for (let k = this.side.get(id); k; k = this.side.get(k.parent)) chain.unshift(k);
      await this.along(chain[0]?.parent ?? id); if (!chain.length) return;
      // Der Weg hinter dem Ziel bleibt zum Wiederholen da: immer dem jüngsten Nachfolger nach.
      for (let k: Kept | undefined = chain[chain.length - 1]; k; ) { const at: number = k.id; k = [...this.side.values()].filter((x) => x.parent === at).sort((a, b) => b.id - a.id)[0]; if (k) chain.push(k); }
      const old = this.future; this.future = chain.reverse(); for (const k of chain) this.side.delete(k.id); for (const k of old) this.side.set(k.id, k); this.prune(); this.bus.emit('change', undefined); await this.along(id);
    });
  }
  /** Entlang des jetzigen Wegs; die Kennungen steigen auf jedem Weg an. */
  private async along(id: number): Promise<void> { while (this.last && this.last.id > id) await this.one('undo'); while (this.future.length && this.future[this.future.length - 1]!.id <= id) await this.one('redo'); }
  clear() { this.past = []; this.future = []; this.side.clear(); this.base = 0; this.bus.emit('change', undefined); }
}
