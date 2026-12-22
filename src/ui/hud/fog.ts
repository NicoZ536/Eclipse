/** Kartennebel: aufgedeckt durch entdeckte Räume und durch begangene Wege. Rein lokal, wird nicht übertragen. */
import type { LevelMap } from '../../contracts/sim';
import { smoothstep } from '../../core/math';

const SIGHT = 11, SOFT = 5;
export class Fog {
  /** Aufdeckung je Zelle, 0..255 */ readonly cells: Uint8ClampedArray;
  /** steigt bei jeder Änderung; Zeichner prüfen darauf */ version = 0;
  /** Zellen noch unentdeckter Geheimräume (Raum-ID + 1); der Blick durch die Wand deckt sie nicht auf */ private hidden: Uint16Array | null = null;
  private rooms = new Set<number>(); private lx = Infinity; private lz = Infinity;
  constructor(readonly map: LevelMap) { this.cells = new Uint8ClampedArray(map.w * map.h); if (map.regionId === 'hub') this.cells.fill(255);
    for (const r of map.rooms) if (r.type === 'secret') { const hide = (this.hidden ??= new Uint16Array(map.w * map.h)); this.each(r.x, r.z, r.r + 3, (i) => { hide[i] = r.id + 1; }); }
  }
  private each(x: number, z: number, R: number, fn: (i: number, d: number) => void) {
    const { w, h } = this.map; for (let cz = Math.max(0, Math.floor(z - R)); cz < Math.min(h, z + R); cz++) for (let cx = Math.max(0, Math.floor(x - R)); cx < Math.min(w, x + R); cx++) { const d = Math.hypot(cx + 0.5 - x, cz + 0.5 - z); if (d < R) fn(cz * w + cx, d); }
  }
  seen(x: number, z: number): boolean { const { w, h } = this.map, cx = Math.floor(x), cz = Math.floor(z); return cx >= 0 && cz >= 0 && cx < w && cz < h && this.cells[cz * w + cx]! > 110; }
  sync(discovered: number[]) {
    if (discovered.length === this.rooms.size) return;
    for (const id of discovered) { if (this.rooms.has(id)) continue; this.rooms.add(id); const r = this.map.rooms.find((x) => x.id === id); if (!r) continue; this.stamp(r.x, r.z, r.r + 2, 4);
      for (const l of r.links) { const o = this.rooms.has(l) && this.map.rooms.find((x) => x.id === l); if (o) this.trail(r, o); } }
  }
  /** Weg zwischen zwei entdeckten Nachbarn aufdecken – auch nach Wiederverbindung, wenn er hier nie begangen wurde. */
  private trail(a: { x: number; z: number }, b: { x: number; z: number }) {
    const { w, h, solid } = this.map, at = (p: { x: number; z: number }) => Math.floor(p.z) * w + Math.floor(p.x), from = at(a), to = at(b), prev = new Int32Array(w * h).fill(-1), q = [from]; prev[from] = from;
    // Raummitten können verstellt sein; Start und Ziel dürfen deshalb blockiert sein
    for (let n = 0; n < q.length && prev[to]! < 0; n++) { const i = q[n]!, x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < prev.length && prev[j]! < 0 && (!solid[j] || Math.hypot((j % w) - b.x, Math.floor(j / w) - b.z) < 3 || Math.hypot((j % w) - a.x, Math.floor(j / w) - a.z) < 3)) { prev[j] = i; q.push(j); } }
    if (prev[to]! < 0) return; for (let i = to, n = 0; i !== from; i = prev[i]!, n++) if (n % 4 === 0) this.stamp((i % w) + 0.5, Math.floor(i / w) + 0.5, 5, 3);
  }
  walk(x: number, z: number) { if (Math.hypot(x - this.lx, z - this.lz) < 1.5) return; this.lx = x; this.lz = z; this.stamp(x, z, SIGHT, SOFT); }
  private stamp(x: number, z: number, r: number, soft: number) {
    const R = r + soft, hide = this.hidden; let any = false;
    this.each(x, z, R, (i, d) => { if (hide && hide[i] && !this.rooms.has(hide[i]! - 1)) return; const v = Math.round(255 * smoothstep((R - d) / soft)); if (v > this.cells[i]!) { this.cells[i] = v; any = true; } });
    if (any) this.version++;
  }
}
const fogs = new WeakMap<LevelMap, Fog>();
export const fogOf = (m: LevelMap): Fog => { let f = fogs.get(m); if (!f) fogs.set(m, (f = new Fog(m))); return f; };
