/**
 * Eine Stelle für alles, was kurz angesagt wird: Ortsname, Boss, Aufstieg, Meldungen. Es steht immer nur eine Ansage da, die übrigen warten.
 * Reine Rechnung ohne DOM; gezeichnet wird in moments.ts. Die Uhr läuft nur, solange die Ansage zu sehen ist: Hinter Fenstern oder während eines Bossauftritts geht so nichts verloren.
 */

/** 0 Beiwerk (Raumname) · 1 gut zu wissen · 2 wichtig (Warnung, Ziel) · 3 großer Augenblick (Aufstieg, Ortsname) · 4 Boss */
export type Rank = 0 | 1 | 2 | 3 | 4;
export interface Notice { /** gleicher Schlüssel = dieselbe Ansage, sie kommt nicht doppelt */ key: string; rank: Rank; /** so lange steht sie, s */ hold: number; /** so lange reicht es, wenn schon die nächste wartet, s */ least: number; /** so lange darf sie warten, s; danach ist sie überholt */ wait: number }

/** Ruhige Lesezeit in s; im Kampf schaut man nur nebenbei hin */
export const readSec = (text: string, fight = false): number => Math.min(11, Math.max(2.6, (1.1 + text.length * 0.075) * (fight ? 1.2 : 1)));
/** Zügige Lesezeit in s, wenn schon etwas wartet */
export const quickSec = (text: string): number => Math.min(9, Math.max(2.2, 0.8 + text.length * 0.06));
/** Wartezeiten: Beiwerk veraltet sofort, Wichtiges kommt auf jeden Fall */ export const WAIT: Record<Rank, number> = { 0: 1.5, 1: 40, 2: Infinity, 3: Infinity, 4: Infinity };

interface Waiting<T> { note: T; age: number }
export class Herald<T extends Notice> {
  current: T | null = null; /** kommt nach einer Unterbrechung nicht noch einmal */ private past: T | null = null; /** Sekunden, die die jetzige Ansage schon zu sehen ist */ shown = 0; private queue: Waiting<T>[] = [];
  get waiting(): readonly T[] { return this.queue.map((q) => q.note); }
  push(note: T) {
    if (this.current?.key === note.key || this.queue.some((q) => q.note.key === note.key)) return;
    const i = this.queue.findIndex((q) => q.note.rank < note.rank); this.queue.splice(i < 0 ? this.queue.length : i, 0, { note, age: 0 });
  }
  /** Wie lange die jetzige Ansage noch steht, s */
  get left(): number { const c = this.current; if (!c) return 0; const next = this.queue[0]?.note; return (next && next.rank >= c.rank ? Math.min(c.least, c.hold) : next && next.rank > 0 ? Math.min(c.hold, c.least * 1.25) : c.hold) - this.shown; }
  /** Rückt um `dt` weiter. `true`: Die Ansage hat gewechselt (`current` ist neu oder leer). */
  step(dt: number): boolean {
    for (const q of this.queue) q.age += dt; this.queue = this.queue.filter((q) => q.age <= q.note.wait); const c = this.current, next = this.queue[0]?.note; if (c) this.shown += dt; if (!c && !next) return false;
    if (c && this.left > 0 && !(next && this.barges(c, next))) return false;
    // Wer für Dringenderes weichen muss, bevor man fertig lesen konnte, kommt danach noch einmal ganz
    if (c && c !== this.past && c.rank > 0 && this.shown < c.least * 0.8) { this.current = null; this.queue.shift(); this.push(c); this.current = next!; this.shown = 0; return true; }
    this.current = this.queue.shift()?.note ?? null; this.shown = 0; return true;
  }
  /** Großes unterbricht Kleines, Wichtiges unterbricht Beiwerk und gut zu Wissendes. */
  private barges(c: T, next: T) { return next.rank > c.rank && (next.rank >= 3 || c.rank < 2); }
  /** Ein Schritt ist geschafft: Was vorher kam und `old` trifft, ist damit überholt. Es wartet nicht länger, und eine unterbrochene Ansage kehrt nicht zurück. Was im selben Augenblick kam, gehört schon zum nächsten Schritt. */
  outdate(old: (n: T) => boolean) { this.queue = this.queue.filter((q) => q.age < 1 || !old(q.note)); if (this.current && this.shown >= 1 && old(this.current)) this.past = this.current; }
  /** Beendet die jetzige Ansage sofort */ drop() { this.current = null; this.shown = 0; }
  /** Entfernt, was `gone` trifft, auch die laufende */
  clear(gone: (n: T) => boolean = () => true): T[] { const out = this.queue.filter((q) => gone(q.note)).map((q) => q.note); this.queue = this.queue.filter((q) => !gone(q.note)); if (this.current && gone(this.current)) { out.unshift(this.current); this.drop(); } return out; }
}
