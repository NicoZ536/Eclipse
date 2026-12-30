import { DatabaseSync, backup } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import { constants, createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, statfsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';
import type { Db } from './db';

/** `vor-inhalt`: vor jedem Wechsel des veröffentlichten Inhalts. Eigener Ordner, damit viele kleine Inhalts-Updates nie die Sicherung vor einem Programm-Update verdrängen. */
export type BackupKind = 'taeglich' | 'vor-update' | 'vor-inhalt';
export interface BackupResult { file: string; bytes: number; at: number }
const NAME = /^spiel-(\d{4}-\d{2}-\d{2})(?:_\d{6})?\.db\.gz$/, /** weniger frei: ältere Sicherungen werden stärker ausgedünnt */ LOW = 500e6, /** bleibt beim Sichern immer frei, für die anderen Dienste des Rechners */ RESERVE = 200e6;
const pad = (n: number) => String(n).padStart(2, '0'), day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const freeBytes = (dir: string) => { const s = statfsSync(dir); return s.bavail * s.bsize; };
/** Schreibt bis auf den Datenträger durch. `fsync` sperrt Node unter `--permission`, `O_SYNC` leistet dasselbe. */
const DURABLE = { flags: (constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_SYNC) as unknown as string, mode: 0o600, highWaterMark: 1 << 18 };
/** Öffnet eine Datenbankdatei nur lesend und prüft sie ganz. */
export function verify(path: string) { const d = new DatabaseSync(path, { readOnly: true }); try { const r = d.prepare('PRAGMA integrity_check').get() as { integrity_check: string }; if (r.integrity_check !== 'ok') throw new Error(`Prüfung fehlgeschlagen: ${r.integrity_check}`); return Number((d.prepare('SELECT count(*) n FROM accounts').get() as { n: number }).n); } finally { d.close(); } }

/** Was die letzte gewöhnliche Sicherung enthielt. Fehlen plötzlich viele Konten, ist wohl die Datenbank beschädigt oder vertauscht: Dann wird nichts Älteres verdrängt. */
interface Known { accounts: number; at: number }
const knownAt = (dir: string) => join(dir, '.stand.json'), known = (dir: string): Known | null => { try { const k = JSON.parse(readFileSync(knownAt(dir), 'utf8')) as Known; return Number.isFinite(k.accounts) && Number.isFinite(k.at) ? k : null; } catch { return null; } };
const shrunk = (was: Known | null, accounts: number, keepDays: number, now: Date) => !!was && now.getTime() - was.at < keepDays * 864e5 && accounts < was.accounts * 0.8 && (!accounts || was.accounts - accounts > 1);
const KINDS: BackupKind[] = ['taeglich', 'vor-update', 'vor-inhalt']; const once = (k: BackupKind) => k !== 'taeglich';
const list = (dir: string) => KINDS.flatMap((k) => { const at = join(dir, k); return existsSync(at) ? readdirSync(at).filter((f) => NAME.test(f)).map((f) => join(at, f)) : []; });
/** Gibt es Sicherungen, von welcher Art auch immer? */ export const hasBackups = (dir: string) => list(dir).length > 0;
export const backupBytes = (dir: string) => list(dir).reduce((n, f) => { try { return n + statSync(f).size; } catch { return n; } }, 0);

/**
 * Sicherung im laufenden Betrieb: Kopie über SQLite, ganz geprüft, dann gepackt und erst am Ende unter ihrem Namen sichtbar.
 * `maxBytes`: Datenbank und Sicherungen zusammen; darüber wird ausgedünnt wie bei knappem Platz.
 */
export async function backupDb(db: Db, dir: string, kind: BackupKind, keepDays: number, now = new Date(), maxBytes = Infinity, free = freeBytes): Promise<BackupResult> {
  const low = () => free(dir) < LOW || db.bytes + backupBytes(dir) > maxBytes, was = known(dir), thin = () => rotate(join(dir, kind), kind, once(kind) ? (low() ? 2 : 3) : keepDays, now, low());
  const to = join(dir, kind); mkdirSync(to, { recursive: true, mode: 0o700 }); const tmp = join(to, '.laeuft.db'), gz = `${tmp}.gz`, clean = () => { for (const f of [tmp, `${tmp}-wal`, `${tmp}-shm`, `${tmp}-journal`, gz]) rmSync(f, { force: true }); };
  const time = `_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`; let file = join(to, `spiel-${day(now)}${once(kind) ? time : ''}.db.gz`); clean();
  // Kopie und gepackte Datei liegen kurz nebeneinander. Reicht der Platz nicht, bleibt alles, wie es ist, und der Betreiber erfährt es.
  const need = db.bytes * 2 + RESERVE; if (free(dir) < need && !shrunk(was, Number(db.get<{ n: number }>('SELECT count(*) n FROM accounts')!.n), keepDays, now)) thin(); if (free(dir) < need) throw new Error(`Zu wenig Platz für eine Sicherung: ${Math.round(free(dir) / 1e6)} MB frei, ${Math.round(need / 1e6)} MB nötig.`);
  let keep = false;
  try {
    await backup(db.raw, tmp, { rate: 500 }); const accounts = verify(tmp); keep = shrunk(was, accounts, keepDays, now); if (keep && existsSync(file)) file = join(to, `spiel-${day(now)}${time}.db.gz`);
    await pipeline(createReadStream(tmp), createGzip({ level: 6 }), createWriteStream(gz, DURABLE)); renameSync(gz, file); if (!keep) writeFileSync(knownAt(dir), JSON.stringify({ accounts, at: now.getTime() } satisfies Known), { mode: 0o600 });
  } finally { clean(); }
  if (!keep) thin(); return { file, bytes: statSync(file).size, at: now.getTime() };
}
/**
 * Tägliche Sicherungen der letzten `days` Tage, dazu je Woche die jüngste für acht Wochen. Vor Aktualisierungen und vor jedem Wechsel des Inhalts: je die letzten drei.
 * `low`: Der Platz ist knapp, es bleiben die drei jüngsten Tage und eine Wochensicherung. Nie verschwinden alle älteren: Ist die neueste unbrauchbar, wären sie der letzte Weg zurück.
 * Fremde Dateien bleiben unberührt.
 */
export function rotate(dir: string, kind: BackupKind, keep: number, now = new Date(), low = false) {
  const files = readdirSync(dir).filter((f) => NAME.test(f)).sort().reverse(), stay = new Set(files.slice(0, once(kind) ? keep : 1)), weekly = low ? 1 : 8;
  if (kind === 'taeglich') {
    if (low) { const days = [...new Set(files.map((f) => NAME.exec(f)![1]!))].slice(0, 3); keep = 0; for (const f of files) if (days.includes(NAME.exec(f)![1]!)) stay.add(f); }
    const age = (f: string) => Math.round((Date.parse(day(now)) - Date.parse(NAME.exec(f)![1]!)) / 864e5), weeks = new Set<number>();
    for (const f of files) { if (age(f) < keep) { stay.add(f); continue; } const w = Math.floor((Date.parse(NAME.exec(f)![1]!) / 864e5 + 3) / 7); if (stay.has(f)) continue; if (weeks.size < weekly && !weeks.has(w)) { weeks.add(w); stay.add(f); } }
  }
  for (const f of files) if (!stay.has(f)) rmSync(join(dir, f));
}
export function lastBackup(dir: string): BackupResult | null { const to = join(dir, 'taeglich'); if (!existsSync(to)) return null; const f = readdirSync(to).filter((x) => NAME.test(x)).sort().at(-1); if (!f) return null; const s = statSync(join(to, f)); return { file: join(to, f), bytes: s.size, at: s.mtimeMs }; }
/**
 * Macht eine ausgepackte Sicherung bereit, die laufende Datenbank zu ersetzen. Geräte kennen spätere Fassungen, als sie enthält: Bekämen neue Stände
 * dieselben Nummern noch einmal, hielte ein Gerät den fremden Stand für seinen eigenen und überschriebe ihn. Neue Fassungen beginnen darum bei der
 * Uhrzeit in Sekunden; so schnell zählt kein Konto. Das neue Kennzeichen (`line`) sagt den Geräten, dass ihr Wissen über den
 * Server nicht mehr gilt: Sonst nähme eines den zurückgedrehten Stand still an, sobald ein anderes gespeichert hat. Anmeldungen enden, sonst lebten seither abgemeldete Geräte wieder auf.
 */
export function prepareRestore(path: string, now = Date.now()) {
  const d = new DatabaseSync(path); try { d.exec('BEGIN IMMEDIATE'); d.prepare("INSERT INTO meta (key,value) VALUES ('rev_floor',?) ON CONFLICT(key) DO UPDATE SET value=max(CAST(value AS INTEGER),CAST(excluded.value AS INTEGER))").run(String(Math.floor(now / 1000))); d.prepare("INSERT INTO meta (key,value) VALUES ('line',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(randomBytes(9).toString('base64url')); d.exec('DELETE FROM sessions; COMMIT'); } finally { d.close(); }
}
/** Packt eine Sicherung aus und prüft sie; ersetzt nichts. */
export async function unpack(file: string, to: string): Promise<number> { rmSync(to, { force: true }); if (file.endsWith('.gz')) await pipeline(createReadStream(file), createGunzip(), createWriteStream(to, DURABLE)); else await pipeline(createReadStream(file), createWriteStream(to, DURABLE)); try { return verify(to); } catch (e) { rmSync(to, { force: true }); throw e; } }
