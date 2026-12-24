/**
 * Bestenliste der Kette des Tages (Schema 3).
 * Es zählen nur Läufe, die der Server vom ersten Schritt an gerechnet hat: gemeinsame Aufbrüche vom Portal. Was allein im Browser begann und später umzog, und wer erst unterwegs dazukam, zählt nicht.
 * Gespeichert werden Höhe, Zeit und wer dabei war. Nach außen geht davon nur der Spielname.
 */
import type { RunState } from '../../src/contracts/sim';
import type { LadderRow } from '../../src/contracts/net';
import { FASTEST, dayOf, daySeed, isDay } from '../../src/data/chain';
import type { Db } from './db';

/** Nur ergänzend: zwei eigene Tabellen. Ein gelöschtes Konto verschwindet aus der Liste von selbst. */
export const LADDER_STEP = `CREATE TABLE climbs (
     run_id TEXT PRIMARY KEY, day TEXT NOT NULL, height INTEGER NOT NULL, seconds INTEGER NOT NULL, at INTEGER NOT NULL) STRICT;
   CREATE INDEX climbs_day ON climbs(day, height DESC, seconds);
   CREATE TABLE climbers (
     run_id TEXT NOT NULL REFERENCES climbs(run_id) ON DELETE CASCADE, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, height INTEGER NOT NULL, PRIMARY KEY (run_id, account_id)) STRICT;
   CREATE INDEX climbers_account ON climbers(account_id);`;

/** So viele Tage bleibt eine Liste liegen */ export const KEEP_DAYS = 30;
const DAY_MS = 86_400_000, MOST = 100;
/** Was der Lauf zu Beginn war (Tabelle `runs`) */ export interface Begun { id: string; region: string; difficulty: string; seed: number; startedAt: number }

export class Ladder {
  constructor(private db: Db, private now: () => number = Date.now) {}
  /** Ein Ergebnis gilt nur, wenn Gebiet, Schwierigkeit, Tag und Startwert zusammenpassen und der Lauf an diesem Tag begann. Kurz vor Mitternacht Begonnenes zählt für den Tag, an dem es begann. */
  static valid(b: Begun, run: Pick<RunState, 'climb' | 'time'>): boolean {
    const c = run.climb; return !!c && !/^s-|\./.test(b.id) && isDay(c.day) && b.region === 'skychain' && b.difficulty === 'wanderer' && b.seed === daySeed(c.day) && dayOf(b.startedAt) === c.day && Number.isInteger(c.height) && c.height > 0 && run.time >= c.height * FASTEST;
  }
  /** Beim Verbuchen eines Mitspielers, in derselben Transaktion wie die Abrechnung. Ein zweiter Aufruf ändert nichts. */
  enter(b: Begun, accountId: number, run: Pick<RunState, 'climb' | 'time'>): boolean {
    if (!Ladder.valid(b, run)) return false; const c = run.climb!;
    this.db.tx(() => { /* Wer früher ging, war nicht so hoch: Es gilt der höchste Stand, und genannt wird nur, wer ihn erreicht hat */ this.db.run('INSERT INTO climbs (run_id,day,height,seconds,at) VALUES (?,?,?,?,?) ON CONFLICT (run_id) DO UPDATE SET height=excluded.height, seconds=excluded.seconds WHERE excluded.height>height', b.id, c.day!, c.height, Math.round(run.time), this.now()); this.db.run('INSERT OR IGNORE INTO climbers (run_id,account_id,height) VALUES (?,?,?)', b.id, accountId, c.height); });
    return true;
  }
  /** Die besten Gruppen eines Tages: erst die Höhe, dann die Zeit. Dieselbe Gruppe steht nur einmal da. `size` zeigt nur Gruppen dieser Größe. */
  top(day: string, o: { limit?: number; size?: number; me?: number } = {}): LadderRow[] {
    if (!isDay(day)) return []; const limit = Math.min(MOST, Math.max(1, o.limit ?? 20)), out: LadderRow[] = [], seen = new Set<string>();
    for (const r of this.db.all<{ run_id: string; height: number; seconds: number }>('SELECT run_id, height, seconds FROM climbs WHERE day=? ORDER BY height DESC, seconds, at, run_id', day)) {
      const crew = this.db.all<{ id: number; name: string }>('SELECT a.id, a.name FROM climbers c JOIN accounts a ON a.id=c.account_id WHERE c.run_id=? AND c.height=? ORDER BY a.name_key', r.run_id, r.height), key = crew.map((c) => c.id).join(); if (!crew.length || seen.has(key) || (o.size && crew.length !== o.size)) continue;
      seen.add(key); out.push({ place: out.length + 1, names: crew.map((c) => c.name), height: r.height, seconds: r.seconds, own: crew.some((c) => c.id === o.me) }); if (out.length >= limit) break;
    }
    return out;
  }
  /** Mit der täglichen Aufräumarbeit: vergisst alte Listen. */
  prune(): number { const last = dayOf(this.now() - KEEP_DAYS * DAY_MS); return this.db.run('DELETE FROM climbs WHERE day<?', last).changes; }
}
