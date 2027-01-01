/** Veröffentlichte Fassungen in der Datenbank, Dateien nach Prüfsumme daneben auf der Platte. Läuft im Helferfaden; jede Methode ist in sich abgeschlossen. */
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { PatchNote } from '../../src/data/patchnotes';
import { type ContentFile, RELEASE_LIMITS, type ReleaseBrief, type ReleaseDeed, type ReleaseFile, type ReleaseFinding, type ReleaseLog, type ReleaseState, type ReleaseType, SHA } from '../../src/contracts/release';
import { FAULT } from '../fault';
import type { Db } from '../worker/db';

/** 5: veröffentlichte Fassungen, ihre Dateien, der laufende Stand, Protokoll, Testspieler und mit welcher Fassung ein Lauf begann. Nur neue Tabellen: Die vorige Fassung des Dienstes arbeitet ohne sie weiter. */
export const RELEASE_STEP = `CREATE TABLE releases (
     id INTEGER PRIMARY KEY AUTOINCREMENT, sum TEXT NOT NULL DEFAULT '', name TEXT NOT NULL, lines TEXT NOT NULL, state TEXT NOT NULL, findings TEXT NOT NULL DEFAULT '[]', counts TEXT NOT NULL DEFAULT '{}', maps TEXT NOT NULL DEFAULT '[]', files TEXT NOT NULL DEFAULT '[]',
     bytes INTEGER NOT NULL DEFAULT 0, body BLOB, draft BLOB, created_at INTEGER NOT NULL, created_by TEXT NOT NULL, build TEXT NOT NULL DEFAULT '', checked_at INTEGER NOT NULL DEFAULT 0,
     first_at INTEGER NOT NULL DEFAULT 0, last_at INTEGER NOT NULL DEFAULT 0, ended_at INTEGER NOT NULL DEFAULT 0, note_nr REAL NOT NULL DEFAULT 0, note_on INTEGER NOT NULL DEFAULT 0) STRICT;
   CREATE INDEX releases_sum ON releases(sum);
   CREATE TABLE release_files (sha TEXT PRIMARY KEY, type TEXT NOT NULL, bytes INTEGER NOT NULL, stored_at INTEGER NOT NULL) STRICT;
   CREATE TABLE release_state (slot INTEGER PRIMARY KEY CHECK (slot = 1), active INTEGER, probe INTEGER, plan INTEGER, plan_at INTEGER NOT NULL DEFAULT 0, off INTEGER NOT NULL DEFAULT 0, starts INTEGER NOT NULL DEFAULT 0) STRICT;
   INSERT INTO release_state (slot) VALUES (1);
   CREATE TABLE release_path (at INTEGER PRIMARY KEY AUTOINCREMENT, release INTEGER) STRICT;
   CREATE TABLE release_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, who TEXT NOT NULL, what TEXT NOT NULL, release INTEGER, text TEXT NOT NULL) STRICT;
   CREATE TABLE release_guests (account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE, since INTEGER NOT NULL) STRICT;
   CREATE TABLE release_invites (code TEXT PRIMARY KEY, until INTEGER NOT NULL) STRICT;
   CREATE TABLE release_runs (run_id TEXT PRIMARY KEY, sum TEXT NOT NULL) STRICT;`;

/** So lange bleibt eine abgelöste Fassung abrufbar: Offene Seiten spielen mit ihr weiter und laden Bilder und Klänge erst, wenn sie gebraucht werden. */ export const LINGER = 6 * 36e5;
const DAY = 864e5, /** Zeilen des Protokolls */ LOG_MOST = 500, /** Dateien ohne Fassung verfallen: Vielleicht bricht der Editor zwischen Hochladen und Einreichen ab. */ LOOSE = DAY, /** Fehlstarts mit eingeschaltetem Inhalt, ehe der Dienst ihn selbst abschaltet */ TRIES = 3, /** ein Einladungslink gilt */ INVITE = DAY;
interface Row { id: number; sum: string; name: string; lines: string; state: ReleaseState; findings: string; counts: string; maps: string; files: string; bytes: number; created_at: number; created_by: string; build: string; checked_at: number; first_at: number; last_at: number; ended_at: number; note_nr: number; note_on: number }
const COLS = 'id, sum, name, lines, state, findings, counts, maps, files, bytes, created_at, created_by, build, checked_at, first_at, last_at, ended_at, note_nr, note_on';
const brief = (r: Row): ReleaseBrief => ({ id: r.id, sum: r.sum, name: r.name, lines: JSON.parse(r.lines), state: r.state, findings: JSON.parse(r.findings), sections: JSON.parse(r.counts), files: (JSON.parse(r.files) as unknown[]).length, bytes: r.bytes, createdAt: r.created_at, by: r.created_by, build: r.build, checkedAt: r.checked_at, maps: JSON.parse(r.maps), firstAt: r.first_at, lastAt: r.last_at });
export interface ReleaseStand { active: number | null; before: number | null; probe: number | null; plan: { id: number; at: number } | null; off: boolean }
/** Was der Hauptfaden braucht, um eine Fassung auszuliefern */ export interface Served { id: number; sum: string; body: Uint8Array; build: string; state: ReleaseState; files: string[]; nr: number; lines: string[]; will?: number }
export interface Verdict { sum: string; body: Uint8Array | null; findings: ReleaseFinding[]; counts: Record<string, number>; files: ReleaseFile[]; bytes: number; maps: string[] }

export class Releases {
  constructor(private db: Db, /** Ordner der Dateien */ private dir: string, /** zweite Ablage bei den Sicherungen; null = keine */ private spare: string | null, private now: () => number = Date.now) {}

  // ------------------------------------------------------------ Stand
  /** Ein Dienst mit neuerem Schema kann die Tabellen anders nennen; ohne sie gibt es hier schlicht keinen Inhalt. */
  stand(): ReleaseStand {
    const s = this.db.get<{ active: number | null; probe: number | null; plan: number | null; plan_at: number; off: number }>('SELECT * FROM release_state WHERE slot=1')!, before = this.path().at(-2) ?? null;
    return { active: s.active, before: s.active === null ? null : before, probe: s.probe, plan: s.plan === null ? null : { id: s.plan, at: s.plan_at }, off: !!s.off };
  }
  /** Weg der veröffentlichten Fassungen bis zur laufenden; `null` am Anfang steht für das Spiel ohne Inhalt */ private path(): (number | null)[] { return [null, ...this.db.all<{ release: number }>('SELECT release FROM release_path ORDER BY at').map((r) => r.release)]; }
  list(): ReleaseBrief[] { return this.db.all<Row>(`SELECT ${COLS} FROM releases ORDER BY id DESC`).map(brief); }
  logs(): ReleaseLog[] { return this.db.all<ReleaseLog>('SELECT at, who, what, release, text FROM release_log ORDER BY id DESC LIMIT 100'); }
  note(who: string, what: ReleaseDeed, release: number | null, text = '') { this.db.run('INSERT INTO release_log (at,who,what,release,text) VALUES (?,?,?,?,?)', this.now(), who, what, release, text.slice(0, 400)); this.db.run('DELETE FROM release_log WHERE id<=(SELECT max(id) FROM release_log)-?', LOG_MOST); }
  private row(id: number): Row { const r = Number.isSafeInteger(id) ? this.db.get<Row>(`SELECT ${COLS} FROM releases WHERE id=?`, id) : undefined; if (!r) throw FAULT.missing(); return r; }
  one(id: number): ReleaseBrief { return brief(this.row(id)); }

  // ------------------------------------------------------------ Einreichen und prüfen
  /** Legt eine Fassung an, noch ungeprüft. Der Rumpf bleibt, wie er kam, bis die Prüfung ihn durch den bereinigten ersetzt. */
  create(who: string, name: string, lines: string[], draft: Uint8Array): number {
    return this.db.tx(() => {
      const t = this.now(), id = this.db.run("INSERT INTO releases (name,lines,state,draft,created_at,created_by) VALUES (?,?,'checking',?,?,?)", name, JSON.stringify(lines), draft, t, who).id; this.note(who, 'eingereicht', id, name);
      // Zu viele: Die ältesten nie veröffentlichten weichen zuerst, danach die ältesten abgelösten. Laufende, geplante, Test- und vorige Fassung bleiben immer.
      const s = this.stand(), held = new Set([id, s.active, s.before, s.probe, s.plan?.id]); for (let n = this.db.get<{ n: number }>('SELECT count(*) n FROM releases')!.n; n > RELEASE_LIMITS.kept; n--) { const old = this.db.all<{ id: number }>('SELECT id FROM releases ORDER BY first_at>0, id').find((r) => !held.has(r.id)); if (!old) break; this.remove(old.id); } return id;
    });
  }
  /** Rumpf für die Prüfung: der eingereichte oder, bei einer Nachprüfung, der gespeicherte Inhalt */
  forCheck(id: number): { draft: Uint8Array | null; body: Uint8Array | null; files: ReleaseFile[]; stored: [string, { type: ReleaseType; bytes: number }][] } {
    const r = this.db.get<{ draft: Uint8Array | null; body: Uint8Array | null; files: string }>('SELECT draft, body, files FROM releases WHERE id=?', id); if (!r) throw FAULT.missing(); return { draft: r.draft, body: r.body, files: JSON.parse(r.files), stored: this.db.all<{ sha: string; type: ReleaseType; bytes: number }>('SELECT sha, type, bytes FROM release_files').filter((f) => existsSync(this.at(f.sha))).map((f) => [f.sha, { type: f.type, bytes: f.bytes }]) };
  }
  checked(id: number, v: Verdict, build: string): ReleaseBrief {
    return this.db.tx(() => {
      const r = this.row(id), bad = v.findings.some((f) => f.level === 'error'), state: ReleaseState = bad || !v.body ? 'bad' : 'good';
      // Eine schon veröffentlichte Fassung behält ihren Inhalt, auch wenn sie zum neuen Programm nicht mehr passt: Der Entwickler braucht ihn zum Reparieren.
      this.db.run('UPDATE releases SET state=?, findings=?, build=?, checked_at=? WHERE id=?', state, JSON.stringify(v.findings), build, this.now(), id);
      if (!r.sum || state === 'good') this.db.run('UPDATE releases SET sum=?, counts=?, maps=?, files=?, bytes=?, body=coalesce(?,body), draft=CASE WHEN ? THEN NULL ELSE draft END WHERE id=?', v.sum, JSON.stringify(v.counts), JSON.stringify(v.maps), JSON.stringify(v.files), v.bytes, v.body, Number(state === 'good'), id);
      this.note('Server', state === 'good' ? 'geprüft' : 'abgelehnt', id, state === 'good' ? '' : v.findings.find((f) => f.level === 'error')?.text ?? ''); return this.one(id);
    });
  }
  /** Beim Start: Was ein Neustart mitten in der Prüfung liegen ließ */ unfinished(): number[] { return this.db.all<{ id: number }>("SELECT id FROM releases WHERE state='checking' ORDER BY id").map((r) => r.id); }
  /** Abschnitte und Dateiliste, für Vergleich und „Als Projekt öffnen“ */
  content(id: number): { sections: Record<string, object>; files: ReleaseFile[] } { const r = this.db.get<{ body: Uint8Array | null; files: string }>('SELECT body, files FROM releases WHERE id=?', id); if (!r?.body) throw FAULT.missing(); return { sections: (JSON.parse(gunzipSync(r.body).toString('utf8')) as ContentFile).sections, files: JSON.parse(r.files) }; }
  /** Regeln einer Summe, für den Helfer und die Hallen; null = gibt es nicht (mehr) */
  sections(sum: string): Record<string, object> | null { const r = this.db.get<{ body: Uint8Array | null }>('SELECT body FROM releases WHERE sum=? AND body IS NOT NULL ORDER BY id DESC LIMIT 1', sum); return r?.body ? (JSON.parse(gunzipSync(r.body).toString('utf8')) as ContentFile).sections : null; }
  /** `base`: nennt zugleich die Nummer, die sie beim Veröffentlichen bekäme (`will`) */
  served(id: number, base?: number): Served { const r = this.row(id), b = this.db.get<{ body: Uint8Array | null }>('SELECT body FROM releases WHERE id=?', id)!.body; if (!b) throw FAULT.missing(); return { id, sum: r.sum, body: b, build: r.build, state: r.state, files: this.names(r), nr: r.note_nr, lines: JSON.parse(r.lines), ...(base === undefined ? {} : { will: this.numberFor(r, base) }) }; }
  private names(r: Row): string[] { return (JSON.parse(r.files) as ReleaseFile[]).map((f) => { const t = this.db.get<{ type: string }>('SELECT type FROM release_files WHERE sha=?', f.sha); return `${f.sha}.${t?.type ?? 'bin'}`; }); }
  /** Abgelöste Fassungen, die offene Seiten noch spielen: Summe → Dateien und bis wann */
  lingering(): { sum: string; body: Uint8Array; files: string[]; until: number }[] { const active = this.stand().active; return this.db.all<Row & { body: Uint8Array }>(`SELECT ${COLS}, body FROM releases WHERE ended_at>? AND body IS NOT NULL ORDER BY ended_at DESC LIMIT 5`, this.now() - LINGER).filter((r) => r.id !== active).map((r) => ({ sum: r.sum, body: r.body, files: this.names(r), until: r.ended_at + LINGER })); }
  /** Neuigkeiten aller Fassungen auf dem Weg zur laufenden, neueste zuerst */
  notes(): PatchNote[] { return this.db.all<Row>(`SELECT ${COLS} FROM releases WHERE note_on=1 AND lines<>'[]' ORDER BY note_nr DESC LIMIT 8`).map((r) => ({ nr: r.note_nr, date: day(r.first_at), lines: JSON.parse(r.lines) })); }
  rename(id: number, name: string, lines: string[]) { const r = this.row(id); if (r.first_at) throw FAULT.request(); this.db.run('UPDATE releases SET name=?, lines=? WHERE id=?', name, JSON.stringify(lines), id); }

  // ------------------------------------------------------------ Wechsel
  private set(what: string, ...a: (number | null)[]) { this.db.run(`UPDATE release_state SET ${what} WHERE slot=1`, ...a); }
  /** Nummer, unter der diese Fassung in den Patchnotes steht oder beim Veröffentlichen stehen wird */
  private numberFor(r: Row, base: number): number { const last = this.db.get<{ n: number | null }>('SELECT max(note_nr) n FROM releases WHERE note_nr>=? AND note_nr<?', base, base + 1)!.n ?? base; return r.note_nr || Math.round(last * 100 + 1) / 100; }
  /** Macht diese Fassung zur laufenden. `base`: jüngste Nummer der Patchnotes dieses Programms */
  publish(id: number, who: string, base: number): void {
    this.db.tx(() => {
      const r = this.row(id), t = this.now(), s = this.stand(); if (r.state !== 'good') throw FAULT.request(); if (s.active === id) return;
      // 83 → 83,01 → 83,02: Die Nummern eines Programms steigen immer, auch über Zurückgenommenes hinweg
      const nr = this.numberFor(r, base);
      if (s.active !== null) this.db.run('UPDATE releases SET ended_at=? WHERE id=?', t, s.active); this.db.run('UPDATE releases SET first_at=CASE WHEN first_at=0 THEN ? ELSE first_at END, last_at=?, note_nr=?, note_on=1 WHERE id=?', t, t, nr, id);
      // Eine Fassung steht nur einmal auf dem Weg: Wird eine frühere erneut veröffentlicht, führt „Zurücknehmen“ zu der, die eben noch lief.
      this.db.run('DELETE FROM release_path WHERE release=?', id); this.db.run('INSERT INTO release_path (release) VALUES (?)', id); this.set('active=?, off=0, starts=0', id); if (s.plan?.id === id) this.set('plan=NULL, plan_at=0'); if (s.probe === id) this.set('probe=NULL'); this.note(who, 'veröffentlicht', id, r.name);
    });
  }
  /** Zurück zur vorigen Fassung auf dem Weg, am Anfang zum Spiel ohne Inhalt */
  back(who: string): number | null {
    return this.db.tx(() => {
      const s = this.stand(); if (s.active === null) throw FAULT.missing(); const t = this.now(); this.db.run('UPDATE releases SET ended_at=?, note_on=0 WHERE id=?', t, s.active); this.db.run('DELETE FROM release_path WHERE release=?', s.active);
      const to = s.before; this.set('active=?, off=0, starts=0', to); if (to !== null) this.db.run('UPDATE releases SET last_at=?, ended_at=0 WHERE id=?', t, to); this.note(who, 'zurückgenommen', s.active, to === null ? 'zurück zum Spiel ohne veröffentlichten Inhalt' : `zurück zu Fassung ${to}`); return to;
    });
  }
  plan(id: number | null, at: number, who: string) { this.db.tx(() => { const s = this.stand(); if (id === null) { if (!s.plan) return; this.set('plan=NULL, plan_at=0'); this.note(who, 'plan aufgehoben', s.plan.id); return; } if (this.row(id).state !== 'good') throw FAULT.request(); this.set('plan=?, plan_at=?', id, at); this.note(who, 'geplant', id, new Date(at).toISOString()); }); }
  probe(id: number | null, who: string) { this.db.tx(() => { const s = this.stand(); if (s.probe === id) return; if (id !== null && this.row(id).state !== 'good') throw FAULT.request(); this.set('probe=?', id); if (id === null) { this.db.run('DELETE FROM release_guests'); this.db.run('DELETE FROM release_invites'); } this.note(who, id === null ? 'test aus' : 'test an', id ?? s.probe); }); }
  /** Notschalter des Betreibers */ power(on: boolean, who: string) { this.db.tx(() => { if (this.stand().off !== on) return; this.set('off=?, starts=0', Number(!on)); this.note(who, on ? 'eingeschaltet' : 'abgeschaltet', this.stand().active); }); }
  /**
   * Zählt Starts mit eingeschaltetem Inhalt; `steady` setzt die Zählung zurück, sobald der Dienst eine Weile läuft. Fällt er mit einer Fassung mehrmals hintereinander gleich wieder um, schaltet er sie ab:
   * Sonst bliebe das Spiel für alle fort, bis ein Mensch eingreift.
   */
  starting(): boolean { return this.db.tx(() => { const s = this.db.get<{ active: number | null; starts: number; off: number }>('SELECT active, starts, off FROM release_state WHERE slot=1')!; if (s.active === null || s.off) return true; if (s.starts >= TRIES) { this.set('off=1, starts=0'); this.note('Server', 'abgeschaltet', s.active, `Der Dienst startete ${TRIES}-mal hintereinander nicht richtig.`); return false; } this.set('starts=starts+1'); return true; }); }
  steady() { this.set('starts=0'); }
  /** Der Betreiber hält den Dienst an, ehe die Minute um ist: Dieser Start war keiner, der misslang. Frühere Fehlstarts zählen weiter. */ leaving() { this.set('starts=MAX(0, starts-1)'); }
  remove(id: number) { this.db.tx(() => { const s = this.stand(); if ([s.active, s.probe, s.plan?.id].includes(id)) throw FAULT.request(); this.row(id); this.db.run('DELETE FROM releases WHERE id=?', id); this.db.run('DELETE FROM release_path WHERE release=?', id); }); }

  // ------------------------------------------------------------ Testspieler
  invite(code: string) { this.db.run('DELETE FROM release_invites WHERE until<=?', this.now()); this.db.run('INSERT OR REPLACE INTO release_invites (code,until) VALUES (?,?)', code, this.now() + INVITE); }
  /** Löst eine Einladung ein. false = gilt nicht oder alle Plätze sind vergeben */
  accept(code: string, accountId: number, name: string): boolean {
    return this.db.tx(() => { const s = this.stand(); if (s.probe === null || !this.db.get('SELECT 1 x FROM release_invites WHERE code=? AND until>?', code, this.now())) return false; if (this.db.get('SELECT 1 x FROM release_guests WHERE account_id=?', accountId)) return true; if (this.guests().length >= RELEASE_LIMITS.guests) return false; this.db.run('INSERT INTO release_guests (account_id,since) VALUES (?,?)', accountId, this.now()); this.note(name, 'gast da', s.probe); return true; });
  }
  guests(): { id: number; name: string }[] { return this.db.all('SELECT a.id, a.name FROM release_guests g JOIN accounts a ON a.id=g.account_id ORDER BY g.since'); }

  // ------------------------------------------------------------ Läufe
  /** Mit welcher Fassung ein Lauf begann: Mit deren Regeln wird er auch abgerechnet, selbst nach einem Absturz. */
  runWith(runId: string, sum: string) { this.db.run('INSERT OR REPLACE INTO release_runs (run_id,sum) VALUES (?,?)', runId, sum); }
  /** leer = begann ohne Inhalt, null = unbekannt, der Lauf stammt aus einem älteren Dienst */
  runSum(runId: string): string | null { return this.db.get<{ sum: string }>('SELECT sum FROM release_runs WHERE run_id=?', runId)?.sum ?? null; }

  // ------------------------------------------------------------ Dateien
  at(sha: string): string { return join(this.dir, sha); }
  /** Welche davon fehlen noch? */
  missing(shas: string[]): string[] { return [...new Set(shas)].filter((s) => SHA.test(s) && !(this.db.get('SELECT 1 x FROM release_files WHERE sha=?', s) && existsSync(this.at(s)))); }
  used(): number { return this.db.get<{ n: number | null }>('SELECT sum(bytes) n FROM release_files')!.n ?? 0; }
  /** Platz für so viele Bytes? Räumt vorher weg, was niemand mehr braucht. */ room(bytes: number): boolean { if (this.used() + bytes <= RELEASE_LIMITS.store) return true; this.sweep(0); return this.used() + bytes <= RELEASE_LIMITS.store; }
  /** Die Datei liegt geprüft unter `from` im selben Ordner. Eine Kopie bleibt bei den Sicherungen, denn in der Datenbank steht nur ihre Prüfsumme. */
  add(sha: string, type: ReleaseType, bytes: number, from: string) {
    if (!SHA.test(sha)) throw FAULT.request(); renameSync(from, this.at(sha)); this.db.run('INSERT INTO release_files (sha,type,bytes,stored_at) VALUES (?,?,?,?) ON CONFLICT(sha) DO UPDATE SET stored_at=excluded.stored_at', sha, type, bytes, this.now()); this.twin(sha);
  }
  private twin(sha: string) { if (!this.spare) return; try { mkdirSync(this.spare, { recursive: true, mode: 0o700 }); const to = join(this.spare, sha); if (!existsSync(to)) { copyFileSync(this.at(sha), `${to}.neu`); renameSync(`${to}.neu`, to); } } catch { /* die Ablage selbst ist heil; beim nächsten Aufräumen folgt die Kopie */ } }
  /** Räumt auf und heilt: Dateien ohne Fassung weichen, fehlende kommen aus der zweiten Ablage zurück. Reste abgebrochener Übertragungen verschwinden. */
  sweep(age = LOOSE): void {
    const t = this.now(), need = new Set(this.db.all<{ files: string }>('SELECT files FROM releases').flatMap((r) => (JSON.parse(r.files) as ReleaseFile[]).map((f) => f.sha))); if (this.db.get("SELECT 1 x FROM releases WHERE state='checking'")) age = Math.max(age, LOOSE);
    for (const f of this.db.all<{ sha: string; stored_at: number }>('SELECT sha, stored_at FROM release_files')) { if (!need.has(f.sha) && t - f.stored_at > age) { this.db.run('DELETE FROM release_files WHERE sha=?', f.sha); for (const d of [this.dir, this.spare]) if (d) rmSync(join(d, f.sha), { force: true }); } else if (!existsSync(this.at(f.sha)) && this.spare && existsSync(join(this.spare, f.sha))) { mkdirSync(this.dir, { recursive: true, mode: 0o700 }); copyFileSync(join(this.spare, f.sha), this.at(f.sha)); } else if (existsSync(this.at(f.sha))) this.twin(f.sha); }
    if (existsSync(this.dir)) for (const e of readdirSync(this.dir)) { const p = join(this.dir, e); if (SHA.test(e) ? !this.db.get('SELECT 1 x FROM release_files WHERE sha=?', e) : t - statSync(p).mtimeMs > 36e5) rmSync(p, { force: true }); }
    this.db.run("DELETE FROM release_runs WHERE run_id NOT IN (SELECT run_id FROM run_results WHERE state='open')");
  }
}
const day = (t: number) => { const d = new Date(t), p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
