import { SOLID } from '../contracts/ids';
import type { Gate, LevelMap } from '../contracts/sim';
import type { BusName, Point } from './desk';

/** Verdeckung (docs/SOUNDDESIGN.md, 6): Was zwischen Ohr und Quelle liegt, dämpft und verdumpft. Reine Rechnung auf der Karte. */
/** Dichte je m Füllung. Wasser, Lava und Leere lassen den Schall durch. */
const DENSE: Record<number, number> = { [SOLID.cliff]: 1, [SOLID.wall]: 1, [SOLID.ruin]: 1, [SOLID.forest]: 0.35 };
/** Geschlossene Tore zählen wie so viele m Material je m Tor */ const GATE: Record<Gate['look'], number> = { portcullis: 0.2, veil: 0.5, thorns: 0.5, fire: 0.3, hidden: 1, trunk: 0, tide: 0, cross: 0, bridge: 0.3, wall: 0.7, giant: 0.2 };
/** Tiefe eines geschlossenen Tors in m, Schrittweite des Strahls */ const DEEP = 2, STEP = 0.7;
/** Je m Material −2 dB und die halbe Grenzfrequenz, höchstens bis hier */ const PER_M = -2, WORST = -9, OPEN = 18000, DULL = 900;
/** ab so viel Material ändert sich nichts mehr */ const FULL = 4.5;

export interface Shade { db: number; hz: number }
export const shadeOf = (metres: number): Shade => ({ db: metres ? Math.max(WORST, PER_M * metres) : 0, hz: Math.max(DULL, OPEN * 0.5 ** metres) });
/** Eigenes, Gefahr, Bosse und Oberfläche dämpft nie eine Wand: Was mich trifft, muss ich hören. */
export const shaded = (b: BusName) => b === 'foe' || b === 'ally' || b === 'world' || b === 'air';

/** Sicht des Ohrs auf eine Karte. Die Tore liest sie laufend mit, darum wirkt ein geöffnetes sofort. */
export class Hearing {
  private map: LevelMap | null = null; private gates: readonly Gate[] = []; private sig = 0; /** zählt jede Änderung an den Toren */ version = 0; /** Strahlen seit dem Anlegen, für die Messung */ rays = 0;
  /** Liefert, ob sich ein Tor geändert hat. */
  look(map: LevelMap | null | undefined, gates: readonly Gate[] | undefined): boolean {
    let sig = 1; for (const g of gates ?? []) sig = (sig * 31 + (g.closed ? 2 : 1)) | 0; const same = map === this.map && sig === this.sig; this.map = map ?? null; this.gates = gates ?? []; this.sig = sig; if (!same) this.version++; return !same;
  }
  /** Material zwischen zwei Punkten in m, höchstens FULL. Der letzte Meter zählt nicht: Eine Fackel an der Wand ist nicht hinter ihr. */
  between(a: Point, b: Point): number {
    const m = this.map, d = Math.hypot(b.x - a.x, b.z - a.z); if (!m?.solid || d < 2) return 0; this.rays++; const ux = (b.x - a.x) / d, uz = (b.z - a.z) / d; let sum = 0;
    for (let t = 0.6; t < d - 1 && sum < FULL; t += STEP) { const i = Math.floor(a.z + uz * t) * m.w + Math.floor(a.x + ux * t); if (m.solid[i]) sum += (DENSE[m.fill[i]!] ?? 0) * STEP; }
    for (const g of this.gates) if (g.closed && sum < FULL) sum += this.crosses(g, a, b) ? GATE[g.look] * DEEP : 0;
    return Math.min(FULL, sum);
  }
  /** Schneidet die Strecke das Tor? Längsachse wie in der Simulation (cos rot, −sin rot). */
  private crosses(g: Gate, a: Point, b: Point): boolean {
    const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), side = (p: Point) => (p.x - g.x) * -uz + (p.z - g.z) * ux, sa = side(a), sb = side(b); if (sa * sb >= 0) return false;
    const k = sa / (sa - sb), x = a.x + (b.x - a.x) * k - g.x, z = a.z + (b.z - a.z) * k - g.z; return Math.abs(x * ux + z * uz) <= g.len / 2 + 0.5;
  }
}
