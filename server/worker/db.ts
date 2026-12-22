import { DatabaseSync, type StatementSync } from 'node:sqlite';
import { chmodSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { MIGRATIONS } from './migrations';

/** Einziger Zugang zu SQLite. Ein Wechsel der Datenbank beträfe nur diese Datei und `backup.ts`. */
export class Db {
  readonly raw: DatabaseSync; private cache = new Map<string, StatementSync>(); private inside = false;
  constructor(readonly path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    this.raw = new DatabaseSync(path); if (path !== ':memory:') chmodSync(path, 0o600);
    // FULL: Ein bestätigter Stand übersteht auch einen Stromausfall. Kleiner Zwischenspeicher, der Rechner hat wenig frei.
    this.raw.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA cache_size=-4000; PRAGMA journal_size_limit=8000000; PRAGMA secure_delete=ON');
    try { this.migrate(); } catch (e) { this.raw.close(); throw e; }
  }
  private st(sql: string) { let s = this.cache.get(sql); if (!s) this.cache.set(sql, (s = this.raw.prepare(sql))); return s; }
  get<T>(sql: string, ...a: any[]): T | undefined { return this.st(sql).get(...a) as T | undefined; }
  all<T>(sql: string, ...a: any[]): T[] { return this.st(sql).all(...a) as T[]; }
  run(sql: string, ...a: any[]): { changes: number; id: number } { const r = this.st(sql).run(...a); return { changes: Number(r.changes), id: Number(r.lastInsertRowid) }; }
  /** Alles oder nichts. Innerhalb einer laufenden Transaktion gehört der Aufruf zu ihr. */
  tx<T>(work: () => T): T {
    if (this.inside) return work(); this.raw.exec('BEGIN IMMEDIATE'); this.inside = true;
    try { const r = work(); this.raw.exec('COMMIT'); return r; } catch (e) { try { this.raw.exec('ROLLBACK'); } catch { /* schon beendet */ } throw e; } finally { this.inside = false; }
  }
  /** Kennzeichen dieser Datenbank: wechselt nur, wenn eine Sicherung zurückgespielt wird (backup.ts) */ get line() { return this.get<{ value: string }>("SELECT value FROM meta WHERE key='line'")?.value ?? ''; }
  /** belegte Bytes ohne freie Seiten: Gelöschtes zählt sofort nicht mehr */ get bytes() { const n = (p: string) => Object.values(this.get<Record<string, number>>(`PRAGMA ${p}`)!)[0]!; return (n('page_count') - n('freelist_count')) * n('page_size'); }
  get version() { return this.get<{ user_version: number }>('PRAGMA user_version')!.user_version; }
  /** Ältere Dienste dürfen mit einem neueren Schema weiterarbeiten, solange `min_reader` sie noch zulässt. */
  private migrate() {
    const have = this.version; if (have > MIGRATIONS.length) {
      const min = Number(this.get<{ value: string }>("SELECT value FROM meta WHERE key='min_reader'")?.value ?? Infinity); if (min > MIGRATIONS.length) throw new Error(`Die Datenbank stammt aus einer neueren Fassung (Schema ${have}, mindestens ${min}). Diese Fassung kennt nur ${MIGRATIONS.length}.`); return;
    }
    for (let v = have; v < MIGRATIONS.length; v++) this.tx(() => { this.raw.exec(MIGRATIONS[v]!); this.raw.exec(`PRAGMA user_version=${v + 1}`); });
  }
  close() { this.cache.clear(); try { this.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* gesperrt: WAL bleibt liegen und gilt weiter */ } this.raw.close(); }
}
