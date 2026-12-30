/** Kleiner Verteiler für Ereignisse. Ein Fehler in einem Empfänger hält die anderen nicht auf. */
export class Bus<E extends object> {
  private ears = new Map<keyof E, Set<(e: never) => void>>();
  on<K extends keyof E>(type: K, fn: (e: E[K]) => void): () => void { let l = this.ears.get(type); if (!l) this.ears.set(type, (l = new Set())); l.add(fn as never); return () => { l.delete(fn as never); }; }
  emit<K extends keyof E>(type: K, e: E[K]): void { for (const fn of [...(this.ears.get(type) ?? [])]) { try { (fn as (e: unknown) => void)(e); } catch (x) { console.error(`Editor, Ereignis ${String(type)}`, x); } } }
}
/** Sammelt Abmeldungen, damit ein Fenster beim Schließen nichts zurücklässt. */
export class Tidy { private list: (() => void)[] = []; add<T extends (() => void) | { dispose(): void }>(d: T): T { this.list.push(typeof d === 'function' ? d : () => d.dispose()); return d; } dispose() { for (const f of this.list.splice(0).reverse()) f(); } }
