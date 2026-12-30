import { Bus } from './bus';

/** Ein Schritt im Verlauf. `redo` läuft beim Eintragen nur, wenn `do` ihn ausführt, nicht bei `record`. */
export interface Step { label: string; /** Modul, für Filter in der Verlaufsliste */ scope?: string; redo(): void | Promise<void>; undo(): void | Promise<void>; /** Schritte mit gleichem Schlüssel kurz hintereinander werden einer (Ziehen an einem Regler) */ merge?: string }
export interface Entry { id: number; label: string; scope: string; at: number; done: boolean }
interface Kept extends Step { id: number; at: number; /** mit einem zurückgeholten Schritt verschmilzt nichts mehr */ closed?: boolean }
const MERGE_MS = 1200;

/** Rückgängig und Wiederholen für den ganzen Editor. Alle Module schreiben in denselben Verlauf, sonst stimmte die Reihenfolge nicht. */
export class History {
  readonly bus = new Bus<{ change: void }>(); private past: Kept[] = []; private future: Kept[] = []; private next = 1; private busy = false; private group: Step[] | null = null;
  constructor(private limit = 500, private now: () => number = Date.now) {}
  get canUndo() { return this.past.length > 0; } get canRedo() { return this.future.length > 0; }
  get entries(): Entry[] { const e = (k: Kept, done: boolean): Entry => ({ id: k.id, label: k.label, scope: k.scope ?? '', at: k.at, done }); return [...this.past.map((k) => e(k, true)), ...[...this.future].reverse().map((k) => e(k, false))]; }
  /** Ein Zug an einem Regler wird ein Schritt, gleich wie lange er dauert. */ private drag = false; dragging(on: boolean): void { if (on && !this.drag) { const last = this.past[this.past.length - 1]; if (last) last.closed = true; } this.drag = on; }
  /** Führt den Schritt aus und merkt ihn sich. */
  do(s: Step): void { void s.redo(); this.record(s); }
  /** Merkt sich einen schon ausgeführten Schritt. Innerhalb einer Gruppe wird er Teil von ihr. */
  record(s: Step): void {
    if (this.busy) return; if (this.group) { this.group.push(s); return; } const t = this.now(), last = this.past[this.past.length - 1]; this.future = [];
    if (s.merge && last?.merge === s.merge && !last.closed && (this.drag || t - last.at < MERGE_MS)) { last.redo = s.redo; last.at = t; last.label = s.label; } else { this.past.push({ ...s, id: this.next++, at: t }); if (this.past.length > this.limit) this.past.shift(); } this.bus.emit('change', undefined);
  }
  /** Fasst alles, was `work` ändert, zu einem Schritt zusammen. Scheitert es, wird das bereits Geänderte zurückgenommen. */
  batch<T>(label: string, work: () => T, scope?: string): T {
    if (this.group) return work(); const g: Step[] = []; this.group = g; let r: T;
    try { r = work(); } catch (e) { this.group = null; this.busy = true; try { for (const s of [...g].reverse()) void s.undo(); } finally { this.busy = false; } throw e; }
    this.group = null; if (g.length) this.record({ label, scope, redo: async () => { for (const s of g) await s.redo(); }, undo: async () => { for (const s of [...g].reverse()) await s.undo(); } }); return r;
  }
  private async move(from: Kept[], to: Kept[], how: 'undo' | 'redo'): Promise<string | null> {
    if (this.busy) return null; const s = from.pop(); if (!s) return null; this.busy = true;
    try { await s[how](); s.closed = true; to.push(s); } catch (e) { from.push(s); throw e; } finally { this.busy = false; this.bus.emit('change', undefined); } return s.label;
  }
  undo() { return this.move(this.past, this.future, 'undo'); } redo() { return this.move(this.future, this.past, 'redo'); }
  /** Geht im Verlauf bis nach diesem Schritt; 0 = ganz an den Anfang. */
  async goTo(id: number): Promise<void> { while (this.past.length && this.past[this.past.length - 1]!.id > id && (await this.undo()) !== null); while (this.future.length && this.future[this.future.length - 1]!.id <= id && (await this.redo()) !== null); }
  clear() { this.past = []; this.future = []; this.bus.emit('change', undefined); }
}
