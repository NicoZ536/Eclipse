import type { Actor } from '../contracts/sim';
/** Gleichmäßiges Raster für Nachbarschaftsabfragen. */
export class ActorGrid {
  private cells = new Map<number, Actor[]>();
  private static S = 4;
  private key(cx: number, cz: number) { return cx * 4096 + cz; }
  rebuild(actors: Actor[]) {
    for (const c of this.cells.values()) c.length = 0;
    for (const a of actors) { if (a.dead) continue; const k = this.key(Math.floor(a.x / ActorGrid.S), Math.floor(a.z / ActorGrid.S)); let c = this.cells.get(k); if (!c) this.cells.set(k, (c = [])); c.push(a); }
  }
  each(x: number, z: number, r: number, fn: (a: Actor) => void) {
    const S = ActorGrid.S, x0 = Math.floor((x - r) / S), x1 = Math.floor((x + r) / S), z0 = Math.floor((z - r) / S), z1 = Math.floor((z + r) / S);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const c = this.cells.get(this.key(cx, cz)); if (c) for (const a of c) fn(a); }
  }
}
