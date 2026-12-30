/** Fester Raum eines Schauplatzes als Dreiecke im Gitter: Boden, Wände, Dinge. Reine Rechnung für Kamera, Wege und Hinstellen. */
import type { P3 } from '../../../../pack/shape/cutscenes';

export interface Hit { /** Abstand */ d: number; /** Neigung nach oben: 1 = Boden, 0 = Wand */ up: number }
const CELL = 1, key = (x: number, y: number, z: number) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512), at = (v: number) => Math.min(511, Math.max(-512, Math.floor(v / CELL)));

export class Solid {
  private cells = new Map<number, number[]>(); /** zu groß fürs Gitter, immer geprüft */ private big: number[] = []; private seen: Uint32Array; private stamp = 0;
  /** `tris`: neun Werte je Dreieck */
  constructor(private tris: Float32Array) {
    const n = Math.floor(tris.length / 9); this.seen = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const o = i * 9, lo = [0, 1, 2].map((k) => at(Math.min(tris[o + k]!, tris[o + 3 + k]!, tris[o + 6 + k]!))), hi = [0, 1, 2].map((k) => at(Math.max(tris[o + k]!, tris[o + 3 + k]!, tris[o + 6 + k]!)));
      if ((hi[0]! - lo[0]! + 1) * (hi[1]! - lo[1]! + 1) * (hi[2]! - lo[2]! + 1) > 600) { this.big.push(i); continue; }
      for (let x = lo[0]!; x <= hi[0]!; x++) for (let y = lo[1]!; y <= hi[1]!; y++) for (let z = lo[2]!; z <= hi[2]!; z++) { const k = key(x, y, z), l = this.cells.get(k); if (l) l.push(i); else this.cells.set(k, [i]); }
    }
  }
  get size() { return this.seen.length; }
  /** Nächster Treffer längs der Richtung `d` (Länge 1), höchstens `far` entfernt. `flat`: nur Flächen, auf denen man stehen kann */
  ray(o: P3, d: P3, far: number, flat = false): Hit | null {
    let best: Hit | null = null; const stamp = ++this.stamp, test = (i: number) => { if (this.seen[i] === stamp) return; this.seen[i] = stamp; const h = this.cross(i, o, d); if (h && h.d < (best?.d ?? far) && (!flat || h.up > 0.5)) best = h; };
    for (const i of this.big) test(i);
    // Zelle für Zelle längs des Strahls; ein Treffer hinter der jetzigen Zelle beendet die Suche erst, wenn sie erreicht ist
    const c = [at(o[0]), at(o[1]), at(o[2])], step = d.map((v) => (v > 0 ? 1 : -1)), next = d.map((v, k) => (Math.abs(v) < 1e-9 ? Infinity : ((c[k]! + (v > 0 ? 1 : 0)) * CELL - o[k]!) / v)), add = d.map((v) => (Math.abs(v) < 1e-9 ? Infinity : CELL / Math.abs(v)));
    for (let t = 0, n = 0; t <= Math.min(far, (best as Hit | null)?.d ?? far) && n < 2048; n++) { for (const i of this.cells.get(key(c[0]!, c[1]!, c[2]!)) ?? []) test(i); const k = next[0]! < next[1]! ? (next[0]! < next[2]! ? 0 : 2) : next[1]! < next[2]! ? 1 : 2; t = next[k]!; next[k]! += add[k]!; c[k]! += step[k]!; if (Math.abs(c[k]!) > 512) break; }
    return best;
  }
  private cross(i: number, o: P3, d: P3): Hit | null {
    const T = this.tris, a = i * 9, e1x = T[a + 3]! - T[a]!, e1y = T[a + 4]! - T[a + 1]!, e1z = T[a + 5]! - T[a + 2]!, e2x = T[a + 6]! - T[a]!, e2y = T[a + 7]! - T[a + 1]!, e2z = T[a + 8]! - T[a + 2]!, px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) return null; const inv = 1 / det, tx = o[0] - T[a]!, ty = o[1] - T[a + 1]!, tz = o[2] - T[a + 2]!, u = (tx * px + ty * py + tz * pz) * inv; if (u < -1e-6 || u > 1 + 1e-6) return null;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv; if (v < -1e-6 || u + v > 1 + 1e-6) return null;
    const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t < 1e-5) return null; const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; return { d: t, up: Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1) };
  }
}

/** Mehrere feste Räume zusammen, etwa Schauplatz und dazugestellte Kulissenteile */
export class Room {
  constructor(readonly solids: readonly Solid[]) {}
  ray(o: P3, d: P3, far: number, flat = false): Hit | null { let best: Hit | null = null; for (const s of this.solids) { const h = s.ray(o, d, best?.d ?? far, flat); if (h) best = h; } return best; }
  /** Freie Strecke von `a` nach `b`; sonst der Abstand bis zum Hindernis. `more` prüft noch so weit dahinter. */
  blocked(a: P3, b: P3, more = 0): number | null { const v: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v); if (l < 1e-4) return null; return this.ray(a, [v[0] / l, v[1] / l, v[2] / l], l + more)?.d ?? null; }
  /** Höhe des Bodens unter einer Stelle, von `y` abwärts gesucht; null = darunter ist nichts */
  floor(x: number, y: number, z: number, flat = false): number | null { const h = this.ray([x, y, z], [0, -1, 0], 80, flat); return h ? y - h.d : null; }
  /** Boden für jemanden, der etwa auf Höhe `y` steht: Stufen bis Kniehöhe geht er mit, Dächer über ihm zählen nicht. */
  ground(x: number, y: number, z: number): number { for (const up of [0.6, 1.5, 4, 12]) { const f = this.floor(x, y + up, z, true); if (f !== null && (up <= 1.5 || f > y)) return f; } return this.floor(x, y + 0.6, z, true) ?? y; }
}
