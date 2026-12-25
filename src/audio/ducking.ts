/** Absenktabelle als Daten, docs/SOUNDDESIGN.md, 5.4. Je Bus gilt die stärkste Absenkung, nie die Summe. */
export const DUCK_BUSES = ['own', 'danger', 'boss', 'foe', 'ally', 'world', 'hall', 'music'] as const;
export type DuckBus = (typeof DUCK_BUSES)[number];
/** Im Kampf senkt keine Zeile tiefer: Alles bleibt hörbar. Nur `pet` darf weiter hinunter, dort droht nichts. */ export const FLOOR = -14;
/** Grenzfrequenz des Hintergrundfilters (Welt, Hall, Fremdes, Musik), wenn nichts dämpft */ export const OPEN_HZ = 20000;

export interface DuckRow {
  /** dB je Bus */ db: Partial<Record<DuckBus, number>>;
  /** Zeiten in s; hold null = offen, bis `release` kommt */ in: number; hold: number | null; out: number;
  /** Tiefpass auf dem Hintergrund in Hz */ lowpass?: number;
}
const back = (world: number, music: number, ally = 0, foe = 0) => ({ world, hall: world, music, ally, foe });
export const DUCKS = {
  /** Gefahr gilt mir, bis zum Einschlag */ danger: { db: { ...back(-5, -2, -10, -7), own: -2, boss: -6.5 }, in: 0.015, hold: null, out: 0.15 },
  /** Rot, „jetzt ausweichen“ */ dangerGo: { db: { ...back(-8, -4, -14, -10), own: -3, boss: -7 }, in: 0.01, hold: 0.28, out: 0.15 },
  heavyHit: { db: back(-3, -1, -5, -3), in: 0.005, hold: 0.1, out: 0.12 },
  heavyHurt: { db: { ...back(-5, -3, -9, -7), boss: -5 }, in: 0.005, hold: 0.16, out: 0.2 },
  /** Jeder andere Schaden an mir; die Musik bleibt */ hurt: { db: { ...back(-5, 0, -9, -7), boss: -5 }, in: 0.005, hold: 0.12, out: 0.15 },
  parry: { db: back(-7, -4, -7, -7), in: 0.005, hold: 0.22, out: 0.15 },
  parryHeavy: { db: back(-10, -10, -10, -10), in: 0.005, hold: 0.35, out: 0.2 },
  dodgePerfect: { db: back(-9, -9, -9), in: 0.03, hold: 0.25, out: 0.2, lowpass: 1200 },
  downed: { db: back(-9, -9, -9), in: 0.08, hold: null, out: 0.5, lowpass: 1200 },
  ultimate: { db: back(-8, -4, -12, -10), in: 0.08, hold: null, out: 0.5 },
  bossChannel: { db: back(-4, -2, -6), in: 0.3, hold: null, out: 0.4 },
  bossCall: { db: back(-10, FLOOR, -12, -10), in: 0.06, hold: 0.9, out: 0.6 },
  accent: { db: back(-3, -4), in: 0.04, hold: null, out: 0.3 },
  /** Auch Boss und Eigenes treten zurück, Gefahr nie; dazu öffnet der Mixer die Sprachmitte. */ speech: { db: { ...back(-8, -6, -8, -7), own: -3, boss: -6 }, in: 0.08, hold: null, out: 0.6 },
  /** Stück mit Schichten: die Musik weicht weniger */ speechSoft: { db: { ...back(-8, -3.5, -8, -7), own: -3, boss: -6 }, in: 0.08, hold: null, out: 0.6 },
  /** Kurzer Laut einer Person (utter.ts): Der Rest macht nur etwas Platz, sonst pumpt es bei jeder Zeile. `speech` und `speechSoft` gehören gesprochener Sprache. */ utter: { db: { ...back(-4, -2, -4, -3), boss: -4 }, in: 0.03, hold: null, out: 0.4 },
  /** Einen Kater streicheln: Die Musik tritt weit zurück, Feuer und Umgebung noch weiter, damit man ihn schnurren hört. Er selbst klingt auf `own`. */ pet: { db: back(-18, -14, -18, -18), in: 0.6, hold: null, out: 1.2 },
  /** Wahl eines Segens */ choice: { db: { music: -3 }, in: 0.3, hold: null, out: 0.6 },
  /** Wandlung: Die Musik sinkt selbst (decks.ts), der Rest macht Platz */ bossPhase: { db: { ...back(-10, 0, -12, -10) }, in: 0.06, hold: 0.9, out: 0.6 },
  /** Schadensfenster öffnet sich */ expose: { db: back(-4, -6, -4, -4), in: 0.04, hold: 1.4, out: 0.8 },
  /** Nebeljagd: Nur die Hufe zählen. */ mist: { db: back(-8, -8), in: 0.3, hold: null, out: 0.5 },
  /** Ertränken: Das Wasser schließt sich über dem Kopf. */ drown: { db: back(-3, -3), in: 1.2, hold: null, out: 0.12, lowpass: 600 },
  legendary: { db: back(-5, -5), in: 0.04, hold: 1.2, out: 2 },
  mythic: { db: back(-9, -9), in: 0.04, hold: 1.2, out: 2 },
  window: { db: back(-6, -3), in: 0.2, hold: null, out: 0.2, lowpass: 2500 },
  pause: { db: back(-12, -9), in: 0.2, hold: null, out: 0.2, lowpass: 2500 },
} satisfies Record<string, DuckRow>;
export type DuckName = keyof typeof DUCKS;

interface Active { name: DuckName; row: DuckRow; at: number; end: number }
export type DuckHandle = Active;
/** Anteil 0..1 der vollen Absenkung zur Zeit t; geradlinig in dB */
function share(a: Active, t: number): number {
  if (t <= a.at) return 0; if (t < a.at + a.row.in) return (t - a.at) / a.row.in;
  return t <= a.end ? 1 : Math.max(0, 1 - (t - a.end) / a.row.out);
}
/** Schreibbare Seite eines AudioParam */
export type DuckParam = Pick<AudioParam, 'cancelScheduledValues' | 'setValueAtTime' | 'exponentialRampToValueAtTime'>;

/** Plant alle Absenkungen auf der Uhr des AudioContext, darum unabhängig vom Bildtakt. */
export class Ducking {
  private active: Active[] = [];
  constructor(private params: Partial<Record<DuckBus, DuckParam>>, private filter: DuckParam | null, private clock: () => number) {}

  /** hold in s ersetzt den Wert der Tabelle. Läuft dieselbe Zeile schon, wird sie nur verlängert. */
  trigger(name: DuckName, hold?: number, delay = 0): DuckHandle {
    const row: DuckRow = DUCKS[name], now = this.clock(), at = now + delay, time = hold ?? row.hold, end = time === null ? Infinity : at + Math.max(time, 0) + row.in;
    this.active = this.active.filter((a) => a.end + a.row.out > now); const same = this.active.find((a) => a.name === name && a.end >= at && a.at <= at);
    if (same && end !== Infinity) { if (end > same.end) { same.end = end; this.plan(row, now); } return same; }
    const a: Active = { name, row, at, end }; this.active.push(a); this.plan(row, now); return a;
  }
  /** Beendet eine offene Absenkung; `after` s Nachlauf */
  release(h: DuckHandle | null | undefined, after = 0) { const now = this.clock(), end = Math.max(now, h?.at ?? 0) + after; if (h && h.end > end) { h.end = Math.max(end, h.at + h.row.in); this.plan(h.row, now); } }
  /** Schaltet eine offene Zeile nach Lage ein und aus */
  hold(name: DuckName, on: boolean) { let a: Active | null = null; for (const x of this.active) if (x.name === name && x.end === Infinity) { a = x; break; } if (on && !a) this.trigger(name); else if (!on && a) this.release(a); }
  clear() { const now = this.clock(); for (const a of this.active) if (a.end > now) a.end = Math.max(now, a.at); for (const b of DUCK_BUSES) this.write(b, now); this.write(null, now); }

  /** Absenkung in dB zur Zeit t */
  level(bus: DuckBus, t = this.clock()): number { let min = 0; for (const a of this.active) { const db = a.row.db[bus]; if (db) min = Math.min(min, db * share(a, t)); } return min; }
  /** Grenzfrequenz des Hintergrunds zur Zeit t */
  cutoff(t = this.clock()): number { return OPEN_HZ * 2 ** this.octaves(t); }
  private octaves(t: number) { let min = 0; for (const a of this.active) if (a.row.lowpass) min = Math.min(min, Math.log2(a.row.lowpass / OPEN_HZ) * share(a, t)); return min; }
  /** Reglerwert eines Busses, null = Hintergrundfilter */
  private value(b: DuckBus | null, t: number) { return b ? 10 ** (this.level(b, t) / 20) : this.cutoff(t); }

  private plan(row: DuckRow, now: number) { for (const b of DUCK_BUSES) if (row.db[b]) this.write(b, now); if (row.lowpass) this.write(null, now); }
  /** Zeitpunkte des laufenden Plans, wiederverwendet: Im Kampf wird mehrmals je Sekunde neu geplant. */ private times: number[] = [];
  /** Nimmt nur Zeilen, die diesen Regler überhaupt bewegen; sortiert beim Einfügen, Gleiches einmal. */
  private mark(t: number, now: number) { const { times } = this; if (!(t > now && t < Infinity)) return; let i = times.length; while (i > 1 && times[i - 1]! > t) i--; if (t - times[i - 1]! < 1e-4) return; times.push(0); for (let k = times.length - 1; k > i; k--) times[k] = times[k - 1]!; times[i] = t; }
  /** Knickpunkte aller Hüllkurven, dazwischen Geraden in dB: genau das, was exponentialRamp zieht. Wo zwei sich schneiden, hilft ein Zwischenpunkt. */
  private write(b: DuckBus | null, now: number) {
    const p = b ? this.params[b] : this.filter; if (!p) return; const { times } = this; times.length = 0; times.push(now); let n = 0;
    for (const a of this.active) { if (b ? !a.row.db[b] : !a.row.lowpass) continue; n++; this.mark(a.at, now); this.mark(a.at + a.row.in, now); this.mark(a.end, now); this.mark(a.end + a.row.out, now); }
    p.cancelScheduledValues(now); p.setValueAtTime(this.value(b, now), now);
    for (let i = 1; i < times.length; i++) {
      const from = times[i - 1]!, to = times[i]!;
      if (n > 1) for (let k = 1; k < 4; k++) { const t = from + ((to - from) * k) / 4; p.exponentialRampToValueAtTime(this.value(b, t), t); }
      p.exponentialRampToValueAtTime(this.value(b, to), to);
    }
  }
}
