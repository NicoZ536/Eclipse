import { DatabaseSync, backup } from 'node:sqlite';
import { constants, createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';
import type { Db } from './db';

export type BackupKind = 'taeglich' | 'vor-update';
export interface BackupResult { file: string; bytes: number; at: number }
const NAME = /^spiel-(\d{4}-\d{2}-\d{2})(?:_\d{6})?\.db\.gz$/, LOW = 500e6;
const pad = (n: number) => String(n).padStart(2, '0'), day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const freeBytes = (dir: string) => { const s = statfsSync(dir); return s.bavail * s.bsize; };
/** Schreibt bis auf den Datenträger durch. `fsync` sperrt Node unter `--permission`, `O_SYNC` leistet dasselbe. */
const DURABLE = { flags: (constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_SYNC) as unknown as string, mode: 0o600, highWaterMark: 1 << 18 };
/** Öffnet eine Datenbankdatei nur lesend und prüft sie ganz. */
export function verify(path: string) { const d = new DatabaseSync(path, { readOnly: true }); try { const r = d.prepare('PRAGMA integrity_check').get() as { integrity_check: string }; if (r.integrity_check !== 'ok') throw new Error(`Prüfung fehlgeschlagen: ${r.integrity_check}`); return Number((d.prepare('SELECT count(*) n FROM accounts').get() as { n: number }).n); } finally { d.close(); } }

/** Sicherung im laufenden Betrieb: Kopie über SQLite, ganz geprüft, dann gepackt und erst am Ende unter ihrem Namen sichtbar. */
export async function backupDb(db: Db, dir: string, kind: BackupKind, keepDays: number, now = new Date()): Promise<BackupResult> {
  const to = join(dir, kind); mkdirSync(to, { recursive: true, mode: 0o700 }); const tmp = join(to, '.laeuft.db'), gz = `${tmp}.gz`, clean = () => { for (const f of [tmp, `${tmp}-wal`, `${tmp}-shm`, `${tmp}-journal`, gz]) rmSync(f, { force: true }); };
  const file = join(to, `spiel-${day(now)}${kind === 'vor-update' ? `_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}` : ''}.db.gz`); clean();
  try {
    await backup(db.raw, tmp, { rate: 500 }); verify(tmp); await pipeline(createReadStream(tmp), createGzip({ level: 6 }), createWriteStream(gz, DURABLE)); renameSync(gz, file);
  } finally { clean(); }
  rotate(to, kind, freeBytes(to) < LOW ? 1 : kind === 'vor-update' ? 3 : keepDays, now); return { file, bytes: statSync(file).size, at: now.getTime() };
}
/** Tägliche Sicherungen der letzten `days` Tage, dazu je Woche die jüngste für acht Wochen. Vor Aktualisierungen: die letzten drei. Fremde Dateien bleiben unberührt. */
export function rotate(dir: string, kind: BackupKind, keep: number, now = new Date()) {
  const files = readdirSync(dir).filter((f) => NAME.test(f)).sort().reverse(), stay = new Set(files.slice(0, kind === 'vor-update' || keep === 1 ? keep : 1));
  if (kind === 'taeglich' && keep > 1) {
    const age = (f: string) => Math.round((Date.parse(day(now)) - Date.parse(NAME.exec(f)![1]!)) / 864e5), weeks = new Set<number>();
    for (const f of files) { if (age(f) < keep) { stay.add(f); continue; } const w = Math.floor((Date.parse(NAME.exec(f)![1]!) / 864e5 + 3) / 7); if (weeks.size < 8 && !weeks.has(w)) { weeks.add(w); stay.add(f); } }
  }
  for (const f of files) if (!stay.has(f)) rmSync(join(dir, f));
}
export function lastBackup(dir: string): BackupResult | null { const to = join(dir, 'taeglich'); if (!existsSync(to)) return null; const f = readdirSync(to).filter((x) => NAME.test(x)).sort().at(-1); if (!f) return null; const s = statSync(join(to, f)); return { file: join(to, f), bytes: s.size, at: s.mtimeMs }; }
/**
 * Macht eine ausgepackte Sicherung bereit, die laufende Datenbank zu ersetzen. Geräte kennen spätere Fassungen, als sie enthält: Bekämen neue Stände
 * dieselben Nummern noch einmal, hielte ein Gerät den fremden Stand für seinen eigenen und überschriebe ihn. Neue Fassungen beginnen darum bei der
 * Uhrzeit in Sekunden; so schnell zählt kein Konto. Anmeldungen enden, sonst lebten seither abgemeldete Geräte wieder auf.
 */
export function prepareRestore(path: string, now = Date.now()) {
  const d = new DatabaseSync(path); try { d.exec('BEGIN IMMEDIATE'); d.prepare("INSERT INTO meta (key,value) VALUES ('rev_floor',?) ON CONFLICT(key) DO UPDATE SET value=max(CAST(value AS INTEGER),CAST(excluded.value AS INTEGER))").run(String(Math.floor(now / 1000))); d.exec('DELETE FROM sessions; COMMIT'); } finally { d.close(); }
}
/** Packt eine Sicherung aus und prüft sie; ersetzt nichts. */
export async function unpack(file: string, to: string): Promise<number> { rmSync(to, { force: true }); if (file.endsWith('.gz')) await pipeline(createReadStream(file), createGunzip(), createWriteStream(to, DURABLE)); else await pipeline(createReadStream(file), createWriteStream(to, DURABLE)); try { return verify(to); } catch (e) { rmSync(to, { force: true }); throw e; } }
