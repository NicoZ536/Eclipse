/** Zähler liegen nur im Speicher. Damit niemand ihn füllt, weichen bei Erreichen der Grenze die ältesten Einträge. */
class Counters<V> {
  private map = new Map<string, V>(); constructor(private max = 20_000) {}
  get(k: string) { return this.map.get(k); }
  set(k: string, v: V) { this.map.delete(k); this.map.set(k, v); while (this.map.size > this.max) this.map.delete(this.map.keys().next().value!); }
  delete(k: string) { this.map.delete(k); } get size() { return this.map.size; }
}
export type Clock = () => number;
/** Höchstens `limit` Vorgänge in `span` ms. */
export class Window {
  private seen = new Counters<{ from: number; n: number; before: number }>(); constructor(private limit: number, private span: number, private now: Clock = Date.now) {}
  private at(k: string) { const t = this.now(), e = this.seen.get(k); if (!e || t - e.from >= 2 * this.span) return { from: t, n: 0, before: 0 }; return t - e.from >= this.span ? { from: e.from + this.span, n: 0, before: e.n } : e; }
  /** Sekunden bis zum nächsten erlaubten Vorgang; 0 = jetzt. Das vorige Fenster zählt anteilig, sonst wäre am Rand das Doppelte möglich. */
  wait(k: string): number { const e = this.at(k), gone = this.now() - e.from; return e.n + e.before * (1 - gone / this.span) < this.limit ? 0 : Math.max(1, Math.ceil((this.span - gone) / 1000)); }
  hit(k: string) { const e = this.at(k); this.seen.set(k, { ...e, n: e.n + 1 }); }
  undo(k: string) { const e = this.seen.get(k); if (e && e.n > 0) e.n--; }
  clear(k: string) { this.seen.delete(k); }
}
/** Merkt sich, was sich schon einmal bewährt hat; bei vollem Speicher weicht das Älteste. */
export class Known { private seen = new Counters<true>(); add(k: string) { this.seen.set(k, true); } has(k: string) { return !!this.seen.get(k); } }
/** Nach `free` Fehlern Wartezeit, die sich mit jedem weiteren verdoppelt. Ein Tag Ruhe oder ein Erfolg setzt zurück. */
export class Backoff {
  private seen = new Counters<{ n: number; until: number; last: number }>(); constructor(private free = 5, private first = 30_000, private most = 15 * 60_000, private now: Clock = Date.now) {}
  wait(k: string): number { const e = this.seen.get(k); return e ? Math.max(0, Math.ceil((e.until - this.now()) / 1000)) : 0; }
  hit(k: string) { const t = this.now(), e = this.seen.get(k), n = (e && t - e.last < 864e5 ? e.n : 0) + 1; this.seen.set(k, { n, last: t, until: n >= this.free ? t + Math.min(this.most, this.first * 2 ** Math.min(20, n - this.free)) : 0 }); }
  /** Der Versuch kam gar nicht zur Prüfung */ undo(k: string) { const e = this.seen.get(k); if (e) this.seen.set(k, { ...e, n: Math.max(0, e.n - 1), until: 0 }); }
  clear(k: string) { this.seen.delete(k); }
}
/** Ein Anschluss hat bei IPv6 meist ein ganzes /64. */
export function sender(ip: string): string {
  const v4 = /^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1]; if (v4) return v4; if (!ip.includes(':')) return ip.slice(0, 64);
  const [a = '', b] = ip.split('%')[0]!.toLowerCase().split('::'), head = a.split(':').filter(Boolean), tail = b === undefined ? [] : b.split(':').filter(Boolean);
  const all = b === undefined ? head : [...head, ...Array<string>(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail]; return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}
