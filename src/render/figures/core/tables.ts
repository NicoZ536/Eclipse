/** Rechenhilfen des Modellbaus: Länge ohne Zwischenspeicher, Zahlentabelle statt Map, Schrittbetrieb. */

/** Wie Math.hypot(x, y, z), aber ohne Umweg über Argumentlisten und mehrfach schneller. Gleiches Verfahren (größter Wert abgespalten, Fehler mitgeführt), damit Normalen und Schwellen bitgleich bleiben. */
export function hypot3(x: number, y: number, z: number): number {
  x = Math.abs(x); y = Math.abs(y); z = Math.abs(z); let m = x > y ? x : y; if (z > m) m = z; if (m === 0) return 0; if (!(m < Infinity)) return Math.hypot(x, y, z);
  x /= m; y /= m; z /= m; const a = x * x, b = y * y, s = a + b, t = z * z - (s - a - b); return Math.sqrt(s + t) * m;
}

/** Tabelle Zahl → fortlaufende Nummer mit offener Adressierung. Schlüssel sind ganze Zahlen unter 2^53; `clear` kostet nichts. */
export class KeyTable {
  private keys: Float64Array; private vals: Int32Array; private stamp: Int32Array; private mask: number; private epoch = 1; /** Zahl der Einträge */ size = 0;
  /** `max`: so viele verschiedene Schlüssel kommen höchstens vor */
  constructor(max: number) { let n = 64; while (n < max * 2) n *= 2; this.mask = n - 1; this.keys = new Float64Array(n); this.vals = new Int32Array(n); this.stamp = new Int32Array(n); }
  clear() { this.epoch++; this.size = 0; }
  /** Nummer des Schlüssels; unbekannte bekommen die nächste (dann ist sie gleich dem vorigen `size`). */
  id(k: number): number {
    const { keys, stamp, mask, epoch } = this; let h = Math.imul(k | 0, 0x9e3779b1) ^ Math.imul((k / 4294967296) | 0, 0x85ebca6b); h = (h ^ (h >>> 15)) & mask;
    while (stamp[h] === epoch) { if (keys[h] === k) return this.vals[h]!; h = (h + 1) & mask; }
    stamp[h] = epoch; keys[h] = k; return (this.vals[h] = this.size++);
  }
}

/** Punkte from[0..n) eines Felds mit `size` Werten je Punkt in ein neues Feld gleicher Art. Kopiert wortweise, damit dieselbe Schleife für Gleitkomma und Bytes gilt; ein Punkt muss ganze vier Byte belegen. */
export function pickPoints<T extends Float32Array | Uint8Array>(a: T, size: number, from: Int32Array, n: number): T {
  const w = (a.BYTES_PER_ELEMENT * size) >> 2, src = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2), out = new Uint32Array(n * w); for (let i = 0, o = 0; i < n; i++) { const v = from[i]! * w; for (let k = 0; k < w; k++) out[o++] = src[v + k]!; }
  return new (a.constructor as new (b: ArrayBufferLike) => T)(out.buffer);
}

/** Baut in kleinen Schritten; jedes `yield` ist eine Stelle, an der das Bild weiterlaufen darf. */
export type Steps<T = void> = Generator<void, T, void>;
/** Alle Schritte sofort ausführen. */
export function finishSteps<T>(g: Steps<T>): T { for (;;) { const r = g.next(); if (r.done) return r.value; } }
