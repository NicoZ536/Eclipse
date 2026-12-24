/** Eimer, der sich stetig füllt; false = leer */
export class Bucket {
  private n: number; private at: number;
  constructor(readonly size: number, readonly perSec: number, now: number) { this.n = size; this.at = now; }
  private fill(now: number) { this.n = Math.min(this.size, this.n + ((now - this.at) / 1000) * this.perSec); this.at = now; }
  take(now: number) { this.fill(now); if (this.n < 1) return false; this.n--; return true; }
  some(now: number) { this.fill(now); return this.n >= 1; }
  /** wieder voll: Der Eintrag sagt nichts mehr und darf weg */ full(now: number) { this.fill(now); return this.n >= this.size; }
}

/** Was ein Konto wie oft darf: [auf einmal, danach je Sekunde]. Gilt je Konto über Trennung und Fensterwechsel hinweg. */
export const RATES = {
  /** Einen Stand zu prüfen ist teuer */ hero: [5, 0.5], wear: [8, 1], /** Orts- und Zustandsmeldungen: Jede geht an die ganze Instanz */ place: [10, 0.5],
  /** Freundesanfragen, dazu Annehmen, Entfernen, Blockieren */ ask: [10, 1 / 30], friend: [20, 1],
  /** Namen, die es nicht gibt: Sonst ließe sich hier schneller durchprobieren als bei der Registrierung */ miss: [8, 1 / 300],
  invite: [10, 1 / 6], link: [20, 1 / 3], party: [20, 1], embark: [4, 0.1],
  chat: [5, 0.5], history: [10, 1], report: [5, 1 / 600],
} as const satisfies Record<string, readonly [number, number]>;
export type Rate = keyof typeof RATES;

export class Limits {
  private buckets = new Map<string, Bucket>(); /** Paare, die gerade ruhen → bis wann */ private rests = new Map<string, number>();
  constructor(private now: () => number) {}
  take(what: Rate, who: string) { const k = `${what} ${who}`, now = this.now(); let b = this.buckets.get(k); if (!b) this.buckets.set(k, (b = new Bucket(RATES[what][0], RATES[what][1], now))); return b.take(now); }
  /** Ist noch etwas übrig? Verbraucht nichts. */ has(what: Rate, who: string) { return this.buckets.get(`${what} ${who}`)?.some(this.now()) ?? true; }
  /** Nur einmal je `ms`; true = darf. Unabhängig vom Ausgang gezählt, damit eine Wartezeit nichts über Ablehnung oder Blockieren verrät. */
  once(key: string, ms: number) { if (this.resting(key)) return false; this.rest(key, ms); return true; }
  resting(key: string) { return (this.rests.get(key) ?? 0) > this.now(); } rest(key: string, ms: number) { this.rests.set(key, this.now() + ms); }
  care() { const now = this.now(); for (const [k, b] of this.buckets) if (b.full(now)) this.buckets.delete(k); for (const [k, t] of this.rests) if (t <= now) this.rests.delete(k); }
}
