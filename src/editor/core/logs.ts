import type { LogLine, LogStore } from './module';

/** Meldungen von Editor und Spiel. Gleiche hintereinander zählen hoch, statt die Liste zu fluten. */
export class Logs implements LogStore {
  readonly lines: LogLine[] = []; private ears = new Set<(l: LogLine | null) => void>(); constructor(private limit = 2000) {}
  on(fn: (l: LogLine | null) => void) { this.ears.add(fn); return () => { this.ears.delete(fn); }; }
  add(level: LogLine['level'], text: string, from: string, detail?: unknown) {
    const last = this.lines[this.lines.length - 1]; if (last && last.level === level && last.text === text && last.from === from) { last.count++; last.at = Date.now(); for (const f of this.ears) f(last); return; }
    const l: LogLine = { at: Date.now(), level, text, from, detail, count: 1 }; this.lines.push(l); if (this.lines.length > this.limit) this.lines.splice(0, this.lines.length - this.limit); for (const f of this.ears) f(l);
  }
  clear() { this.lines.length = 0; for (const f of this.ears) f(null); }
}
