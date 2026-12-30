import { SECTIONS, SECTION_INDEX, type SectionKey, type SpanRow } from '../stats';

/** Höchstens so viele Abschnitte merkt sich ein Bild; mehr passen nicht in die Ansicht, die Summen stimmen trotzdem */ const SPANS = 600, DEPTH = 64, EDITOR = SECTION_INDEX.editor;
interface Patch { o: Record<string, unknown>; name: string; own: boolean; was: unknown; now: unknown }

/**
 * Messstellen am laufenden Spiel. Sie hängen sich von außen um Methoden und verschwinden beim Abschalten vollständig: Ohne Profiler kostet keine davon etwas.
 * Verschachteltes zählt nur innen, darum ergibt die Summe aller Abschnitte genau die gemessene Zeit.
 */
export class Probe {
  constructor(/** ms; Tests stellen ihre eigene Uhr */ private clock = () => performance.now()) {}
  on = false; readonly totals = new Float64Array(SECTIONS.length);
  private depth = 0; private secs = new Int16Array(DEPTH); private starts = new Float64Array(DEPTH); private inner = new Float64Array(DEPTH); private rows = new Int32Array(DEPTH); private patches: Patch[] = []; private inEditor = 0;
  /** Abschnitte des laufenden Bildes */ private spans: SpanRow[] = []; private zero = 0;

  begin(at: number) { this.totals.fill(0); this.spans = []; this.zero = at; this.depth = this.inEditor = 0; }
  take(): SpanRow[] { return this.spans; }
  enter(section: number, name: string) {
    if (this.inEditor) section = EDITOR; if (section === EDITOR) this.inEditor++; const d = this.depth++; if (d >= DEPTH) return; const t = this.clock(); this.secs[d] = section; this.starts[d] = t; this.inner[d] = 0;
    if (this.spans.length < SPANS) { this.rows[d] = this.spans.length; this.spans.push([name, t - this.zero, 0, d, section]); } else this.rows[d] = -1;
  }
  leave() {
    if (!this.depth) return; const d = --this.depth; if (d >= DEPTH) return; const ms = this.clock() - this.starts[d]!, s = this.secs[d]!; this.totals[s]! += ms - this.inner[d]!; if (d) this.inner[d - 1]! += ms; if (s === EDITOR) this.inEditor--; const r = this.rows[d]!; if (r >= 0) this.spans[r]![2] = ms;
  }
  /** Zeit, die außerhalb des Bildes anfiel */ add(section: SectionKey, ms: number) { this.totals[SECTION_INDEX[section]]! += ms; }

  /** Legt sich um eine Methode. `section` darf vom Aufruf abhängen; `around` läuft davor und danach (Zähler). */
  wrap<T extends object>(o: T | null | undefined, name: keyof T & string, section: SectionKey | ((...a: never[]) => SectionKey), label: string | ((...a: never[]) => string), around?: { before?(...a: never[]): void; after?(...a: never[]): void }) {
    const f = o?.[name] as unknown; if (!o || typeof f !== 'function') return; const probe = this, rec = o as Record<string, unknown>;
    const now = function (this: unknown, ...a: never[]) { if (!probe.on) return (f as (...x: never[]) => unknown).apply(this, a); probe.enter(SECTION_INDEX[typeof section === 'function' ? section(...a) : section], typeof label === 'function' ? label(...a) : label); around?.before?.(...a); try { return (f as (...x: never[]) => unknown).apply(this, a); } finally { around?.after?.(...a); probe.leave(); } };
    this.patches.push({ o: rec, name, own: Object.hasOwn(o, name), was: f, now }); rec[name] = now;
  }
  /** Nimmt die Messstellen eines Objekts wieder ab, `all` alle. Hat sich inzwischen jemand anderes davorgesetzt, bleibt die Hülle wirkungslos stehen, statt dessen Änderung zu löschen. */
  release(o: object | null | 'all') { this.patches = this.patches.filter((p) => { if (o !== 'all' && p.o !== o) return true; if (p.o[p.name] === p.now) { if (p.own) p.o[p.name] = p.was; else delete p.o[p.name]; } return false; }); }
}
