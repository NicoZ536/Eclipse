/** Register des Spiels für die Dauer des Projekts ergänzen und einzelne Einträge ersetzen. Jede Rücknahme stellt den ursprünglichen Eintrag und seine Stelle wieder her. */
interface Shelf<T> { find(id: string): T | undefined; add(id: string, v: T): void }
const rows = <T>(r: Shelf<T>) => (r as unknown as { m: Map<string, T> }).m;
/** Eingesetzte Fassung → Eintrag des Spiels */ const own = new WeakMap<object, object>();
/** Der Eintrag, wie das Spiel ihn kennt. Spielwerte und Wesen ändern nur ihn: Eine angepasste Fassung steht für sich und bringt ihre eigenen Zahlen mit. */
export const genuine = <T extends object>(v: T): T => (own.get(v) as T | undefined) ?? v;

export class Swaps {
  private undo: (() => void)[] = [];
  /** Neuer Eintrag unter eigener Kennung */
  add<T>(r: Shelf<T>, id: string, v: T): void { r.add(id, v); this.undo.push(() => rows(r).delete(id)); }
  /** Ersetzt einen Eintrag des Spiels an derselben Stelle */
  put<T extends object>(r: Shelf<T>, id: string, v: T): void { const m = rows(r), was = m.get(id); if (!was) return this.add(r, id, v); own.set(v, genuine(was)); m.set(id, v); this.undo.push(() => m.set(id, was)); }
  /** Beliebige Änderung mit ihrer Rücknahme */
  do(run: () => void, back: () => void): void { run(); this.undo.push(back); }
  /** Setzt ein Feld eines Verzeichnisses, auch eines, das es dort noch nicht gibt */
  set<T extends object, K extends keyof T>(o: T, k: K, v: T[K]): void { const was = Object.getOwnPropertyDescriptor(o, k); this.do(() => Object.defineProperty(o, k, { value: v, writable: true, enumerable: true, configurable: true }), () => { if (was) Object.defineProperty(o, k, was); else delete o[k]; }); }
  /** Hängt Einträge an eine Liste, die ihre Identität behält */
  push<T>(l: T[], ...v: T[]): void { this.do(() => void l.push(...v), () => { for (const x of v) { const i = l.lastIndexOf(x); if (i >= 0) l.splice(i, 1); } }); }
  back(): void { for (const f of this.undo.reverse()) f(); this.undo = []; }
}

/**
 * Reihenfolge der Abschnitte der Werkbank: Fähigkeiten, Klassen, Gegenstände, Gegner. Spätere bauen auf früheren auf. Ändert sich einer, werden alle späteren
 * erst abgebaut, dann der Reihe nach neu aufgebaut: So sieht jeder den fertigen Stand vor sich, und kein Eintrag bleibt von gestern liegen.
 */
interface Stage { at: number; swaps: Swaps; build: ((s: Swaps) => void) | null }
const stages: Stage[] = [];
export function stage(at: number): (build: ((s: Swaps) => void) | null) => void {
  const me: Stage = { at, swaps: new Swaps(), build: null }; stages.push(me); stages.sort((a, b) => a.at - b.at);
  return (build) => { const from = stages.indexOf(me), later = stages.slice(from); for (const s of [...later].reverse()) s.swaps.back(); me.build = build; for (const s of later) s.build?.(s.swaps); };
}
export const ORDER = { abilities: 1, classes: 2, gear: 3, creatures: 4 } as const;
