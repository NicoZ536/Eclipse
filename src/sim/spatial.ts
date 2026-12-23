import type { Actor } from '../contracts/sim';
interface Cell { list: Actor[]; n: number }
/** Gleichmäßiges Raster für Nachbarschaftsabfragen. Wird zweimal je Schritt neu gefüllt, darum behalten die Zellen ihre Felder: Ein auf 0 gekürztes gäbe seinen Speicher jedes Mal ab. */
export class ActorGrid {
  private cells = new Map<number, Cell>(); /** Zellen mit Inhalt */ private used: Cell[] = []; private filled = 0;
  private static S = 4;
  private key(cx: number, cz: number) { return cx * 4096 + cz; }
  rebuild(actors: Actor[]) {
    const { cells, used } = this; for (let i = 0; i < this.filled; i++) used[i]!.n = 0; this.filled = 0;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i]!; if (a.dead) continue; const k = this.key(Math.floor(a.x / ActorGrid.S), Math.floor(a.z / ActorGrid.S)); let c = cells.get(k); if (!c) cells.set(k, (c = { list: [], n: 0 }));
      if (!c.n) used[this.filled++] = c; c.list[c.n++] = a;
    }
  }
  /** Schreibt alle Akteure der berührten Zellen ab Stelle 0 nach `out` und liefert ihre Zahl; was dahinter steht, ist alt. */
  collect(x: number, z: number, r: number, out: Actor[]): number {
    const S = ActorGrid.S, x0 = Math.floor((x - r) / S), x1 = Math.floor((x + r) / S), z0 = Math.floor((z - r) / S), z1 = Math.floor((z + r) / S);
    let n = 0; for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const c = this.cells.get(this.key(cx, cz)); if (c) for (let i = 0; i < c.n; i++) out[n++] = c.list[i]!; }
    return n;
  }
  private spare: Actor[][] = [];
  /** Feld für Zwischenergebnisse: nach Gebrauch mit `give` zurück. Verschachtelte Abfragen bekommen je ein eigenes. */
  take(): Actor[] { return this.spare.pop() ?? []; }
  give(l: Actor[]) { this.spare.push(l); }
  each(x: number, z: number, r: number, fn: (a: Actor) => void) { const l = this.take(), n = this.collect(x, z, r, l); for (let i = 0; i < n; i++) fn(l[i]!); this.give(l); }
  /** Lässt Verweise auf längst Verschwundene los. */
  trim() { for (const c of this.cells.values()) c.list.length = c.n; for (const l of this.spare) l.length = 0; }
}
