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
  constructor(readonly max: number) { let n = 64; while (n < max * 2) n *= 2; this.mask = n - 1; this.keys = new Float64Array(n); this.vals = new Int32Array(n); this.stamp = new Int32Array(n); }
  clear() { this.epoch++; this.size = 0; }
  /** Nummer des Schlüssels; unbekannte bekommen die nächste (dann ist sie gleich dem vorigen `size`). */
  id(k: number): number {
    const { keys, stamp, mask, epoch } = this; let h = Math.imul(k | 0, 0x9e3779b1) ^ Math.imul((k / 4294967296) | 0, 0x85ebca6b); h = (h ^ (h >>> 15)) & mask;
    while (stamp[h] === epoch) { if (keys[h] === k) return this.vals[h]!; h = (h + 1) & mask; }
    stamp[h] = epoch; keys[h] = k; return (this.vals[h] = this.size++);
  }
}

/** Tabellen zum Wiederverwenden: Der erste Zugriff auf mehrere frische Megabyte dauert länger als die Rechnung selbst und hielte den Bau in kleinen Schritten auf. */
const spare: KeyTable[] = [], SPARE = 3;
/** Leere Tabelle für höchstens `max` Schlüssel ausleihen */
export function borrowTable(max: number): KeyTable { let at = -1; spare.forEach((t, i) => { if (t.max >= max && (at < 0 || t.max < spare[at]!.max)) at = i; }); return at < 0 ? new KeyTable(max) : spare.splice(at, 1)[0]!; }
/** Ausgeliehenes zurückgeben; behalten werden die größten */
export function returnTable(t: KeyTable) { t.clear(); spare.push(t); if (spare.length > SPARE) spare.sort((a, b) => b.max - a.max).pop(); }
/** Vorrat freigeben, wenn nichts mehr gebaut wird */
export function dropTables() { spare.length = 0; }

/** Punkte from[0..n) eines Felds mit `size` Werten je Punkt in ein neues Feld gleicher Art. Kopiert wortweise, damit dieselbe Schleife für Gleitkomma und Bytes gilt; ein Punkt muss ganze vier Byte belegen. */
export function pickPoints<T extends Float32Array | Uint8Array>(a: T, size: number, from: Int32Array, n: number): T {
  const w = (a.BYTES_PER_ELEMENT * size) >> 2, src = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2), out = new Uint32Array(n * w); for (let i = 0, o = 0; i < n; i++) { const v = from[i]! * w; for (let k = 0; k < w; k++) out[o++] = src[v + k]!; }
  return new (a.constructor as new (b: ArrayBufferLike) => T)(out.buffer);
}

/** Baut in kleinen Schritten; jedes `yield` ist eine Stelle, an der das Bild weiterlaufen darf. `'wait'`: Es wird auf Helfer oder Grafikkarte gewartet, siehe `waitFor`. */
export type Steps<T = void> = Generator<void | 'wait', T, void>;
/** Es wird gerade am Stück gebaut: Warten hülfe niemandem */ let rush = 0;
/** Wartet in Schritten, höchstens `ms` lang; am Stück gebaut (`finishSteps`) gar nicht. */
export function* waitFor(ready: () => boolean, ms: number): Steps { for (const end = performance.now() + ms; !rush && !ready() && performance.now() < end; ) yield 'wait'; }
/** Geht `main` und nutzt dessen Wartezeiten für `side`; fertig, wenn beide es sind. */
export function* meanwhile<T>(main: Steps, side: Steps<T>): Steps<T> {
  try {
    let extra: IteratorResult<void | 'wait', T> | null = null;
    for (let m = main.next(); !m.done; m = main.next()) { if (m.value === 'wait' && !extra?.done) { extra = side.next(); yield extra.done ? undefined : extra.value; } else yield m.value; }
    while (!extra?.done) { extra = side.next(); if (!extra.done) yield extra.value; } return extra.value;
  } finally { main.return(); side.return(undefined as never); }
}
/** Geht `main` und nutzt dessen Wartezeiten für `side`, ohne es zu Ende zu führen: Wer `side` begonnen hat, setzt es später selbst fort und räumt es auf. */
export function* beside<T>(main: Steps<T>, side: Steps<unknown>): Steps<T> {
  try { for (;;) { const m = main.next(); if (m.done) return m.value; if (m.value !== 'wait') { yield m.value; continue; } const s = side.next(); yield s.done ? 'wait' : s.value; } } finally { main.return(undefined as never); }
}
/** Alle Schritte sofort ausführen. */
export function finishSteps<T>(g: Steps<T>): T { rush++; try { for (;;) { const r = g.next(); if (r.done) return r.value; } } finally { rush--; } }

/** Aufruf in Abschnitten: Haltepunkte bisher, davon schon bekannt, Ende des Abschnitts */ let trial: { gone: number; known: number; stop: number } | null = null; const HALT = {};
/** Neuer Programmtext je Abschnitt, ms: im laufenden Bild, und hinter dem Ladebild, wo jeder Neubeginn nur aufhält */ const BIT = { live: 1, covered: 12 }; export const bits = { covered: false }; const end = () => performance.now() + (bits.covered ? BIT.covered : BIT.live);
/** Haltepunkt in Baukasten und Skelett */
export function mark(): void { if (!trial || ++trial.gone <= trial.known) return; const now = performance.now(); if (!trial.stop) trial.stop = end(); else if (now > trial.stop) throw HALT; }
/**
 * Ruft einen Bauplan, ohne das Bild anzuhalten. Beim ersten Mal übersetzt der Browser dabei seinen Programmtext (in WebKit bis 14 ms am Stück, und nach einigen Sekunden hat er ihn wieder vergessen). Darum bricht der Aufruf nach
 * jedem Abschnitt ab und beginnt im nächsten Schritt von vorn: Bekanntes läuft schnell, neu ist nur der nächste Abschnitt. Es gilt der Durchgang, der das Ende erreicht. `run` darf außer seinem Ergebnis nichts hinterlassen.
 */
export function* inBits<T>(run: () => T): Steps<T> {
  for (let known = 0; ; ) { yield; if (rush) return run(); const t = (trial = { gone: 0, known, stop: known ? 0 : end() }); try { return run(); } catch (e) { if (e !== HALT) throw e; } finally { trial = null; } known = t.gone; }
}
