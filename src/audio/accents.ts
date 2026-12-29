import type { Unit } from './raster';

/** Musikalische Akzente nach Rang (docs/SOUNDDESIGN.md, 8.3). Höheres verdrängt Tieferes, Gleiches entfällt. */
export const RANK = { boss_tod: 5, boss_phase: 5, boss_auftritt: 5, gefallen: 5, aufgerichtet: 4, letztes_siegel: 4, siegel: 3, aufstieg: 3, elite: 3, geraeumt: 2, hinterhalt: 2, segen: 2, welle: 1 } as const;
export type AccentKind = keyof typeof RANK;
/** Mindestabstand zweier Beginne in s; Rang 5 und Höheres als der letzte dürfen früher */ export const APART = 6;
/** Verdrängtes verstummt in s */ export const YIELD = 0.04;
/** So lange nach dem Anfang einer Bosszeile beginnt nichts */ const LINE = 1.2;
/** Ein Aufstieg darf warten, bis der Weg frei ist, statt zu entfallen: Er ist die einzige Fanfare und kommt gern zugleich mit einem Siegel. */ const PATIENT = 12;
/** Liegt ein Akzent noch undekodiert im Vorrat, nimmt er den nächsten Schlag nach dieser Zeit in s, statt neben dem Schlag nachzukommen. */ const FETCH = 0.15;
/** Taktlänge ohne laufende Musik; Dauer eines Akzents, solange die Datei fehlt */ const BAR = 2, LENGTH = 4;

export interface Accent { kind: AccentKind; name: string; /** Kontextzeit des ersten Tons */ at: number; /** verdrängt den laufenden */ cut: boolean }
/** Zeit der nächsten Marke frühestens `lead` s von jetzt; null ohne laufendes Raster */
export type Mark = (unit: Unit, lead: number) => number | null;
interface Wish { kind: AccentKind; name: string; rank: number; /** sofort oder auf dem nächsten Schlag */ on: 'now' | 'beat'; from: number; /** so lange nach Beginn landet er auf dem Schlag */ one: number; until: number; /** hat schon einmal auf seine Datei gewartet */ fetched?: boolean }

/** Reine Logik: entscheidet, welcher Akzent wann beginnt. Nie klingen zwei zugleich. */
export class Accents {
  private wishes: Wish[] = []; private running: { rank: number; start: number; end: number } | null = null; private quiet = -99;
  constructor(private length: (name: string) => number = () => LENGTH) {}
  clear() { this.wishes = []; this.running = null; this.quiet = -99; }
  /** Wartendes entfällt, Laufendes klingt weiter */ drop() { this.wishes = []; }
  push(kind: AccentKind, name: string, now: number, o: { on?: 'now' | 'beat'; from?: number; one?: number; bar?: number } = {}) {
    const from = o.from ?? now, late = kind === 'aufstieg' ? PATIENT : o.bar ?? BAR; this.wishes = this.wishes.filter((w) => w.kind !== kind); this.wishes.push({ kind, name, rank: RANK[kind], on: o.on ?? 'beat', from, one: o.one ?? 0, until: from + late });
  }
  /** Ein Boss beginnt zu sprechen: Bis er verständlich ist, setzt kein Akzent ein. Verdrängende (Rang 5) gehen vor. */
  line(now: number) { this.quiet = now + LINE; }
  /** Klänge, die gleich gebraucht werden */ get names(): string[] { return this.wishes.map((w) => w.name); }
  get waiting() { return this.wishes.length; }
  /** Nächster Einsatz innerhalb von `ahead` s, sonst null. In jedem Bild aufrufen. */
  take(now: number, ahead = 0, mark?: Mark, ready?: (name: string) => boolean): Accent | null {
    for (let guard = 0; guard < 8 && this.wishes.length; guard++) {
      let w = this.wishes[0]!; for (const x of this.wishes) if (x.rank > w.rank) w = x;
      if (w.on === 'beat' && !w.fetched && ready && !ready(w.name)) w.from = Math.max(w.from, now + FETCH); w.fetched = true; // einmal: Fehlt die Datei ganz, darf der Ersatz ran
      const r = this.running, from = w.rank < 5 ? Math.max(w.from, this.quiet) : w.from, wait = Math.max(0.02, from - now), at = w.on === 'now' ? Math.max(from, now) : Math.max(from, now, (mark?.('beat', wait + w.one) ?? now + w.one) - w.one);
      const busy = !!r && at < r.end, near = !!r && at - r.start < APART, blocked = !!r && w.rank < 5 && w.rank <= r.rank && (busy || near) || !!r && busy && w.rank <= r.rank;
      if (blocked && w.kind === 'aufstieg') { w.from = Math.max(r!.end, r!.start + APART); if (w.from > w.until) this.remove(w); continue; }
      if (blocked || at > w.until) { this.remove(w); continue; }
      if (at - now > ahead) return null;
      this.remove(w); this.running = { rank: w.rank, start: at, end: at + this.length(w.name) }; return { kind: w.kind, name: w.name, at, cut: busy };
    }
    return null;
  }
  private remove(w: Wish) { this.wishes.splice(this.wishes.indexOf(w), 1); }
}
