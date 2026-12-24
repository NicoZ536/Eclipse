import { randomBytes } from 'node:crypto';
import type { AccountInfo, DeviceInfo } from '../../src/contracts/net';
import { FAULT } from '../fault';
import { nameKey } from '../auth/names';
import type { Db } from './db';
import type { Saves } from './saves';

const DAY = 864e5, SESSION = 90 * DAY, DEVICES = 10, /** so lange wartet eine Abrechnung darauf, gesehen zu werden */ UNSEEN_DAYS = 90, /** so oft wird „zuletzt gesehen“ höchstens geschrieben */ TOUCH = 6 * 36e5;
export interface AccountRow { id: number; public_id: string; name: string; pw_hash: string; recovery_hash: string; created_at: number; save_rev: number }
/** Gültige Anmeldung, wie sie auch der Raumteil erhält */
export interface Login { /** intern, nie nach außen */ accountId: number; publicId: string; name: string; sessionId: number }
/** `ended`: Sitzungen, die dadurch enden; offene Raumverbindungen dieser Geräte trennt der Aufrufer */
export interface Ended { ended: number[] }

export class Accounts {
  constructor(private db: Db, private saves: Saves, private now: () => number = Date.now) {}
  private row(id: number): AccountRow { const a = this.db.get<AccountRow>('SELECT * FROM accounts WHERE id=?', id); if (!a) throw FAULT.login(); return a; }
  info(id: number): AccountInfo {
    const a = this.row(id), unseen = this.db.get<{ n: number }>("SELECT count(*) n FROM run_results WHERE account_id=? AND state='booked' AND seen=0", id)!.n;
    return { id: a.public_id, name: a.name, createdAt: a.created_at, saveRev: a.save_rev, save: this.saves.brief(id, a.save_rev), unseenRuns: unseen, line: this.db.line };
  }
  create(name: string, pwHash: string, recovery: string): number {
    const t = this.now(), r = this.db.run('INSERT INTO accounts (public_id,name,name_key,pw_hash,recovery_hash,created_at,pw_changed_at,last_seen_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(name_key) DO NOTHING', randomBytes(9).toString('base64url').replace(/[-_]/g, 'x'), name, nameKey(name), pwHash, recovery, t, t, t);
    if (!r.changes) throw FAULT.taken(); return r.id;
  }
  taken(name: string) { return !!this.db.get('SELECT 1 FROM accounts WHERE name_key=?', nameKey(name)); }
  /** Nur für die Passwortprüfung im Hauptfaden */
  credentials(by: { name: string } | { id: number }) { const a = 'id' in by ? this.db.get<AccountRow>('SELECT * FROM accounts WHERE id=?', by.id) : this.db.get<AccountRow>('SELECT * FROM accounts WHERE name_key=?', nameKey(by.name)); return a ? { id: a.id, name: a.name, pwHash: a.pw_hash, recoveryHash: a.recovery_hash } : null; }
  /** Zwischen Prüfung und Anmeldung liegt die lange Berechnung: Hat sich das Passwort inzwischen geändert, gilt sie nicht mehr. */
  login(id: number, pwHash: string, tokenHash: string, device: string, better?: string): AccountInfo & Ended {
    return this.db.tx(() => {
      const a = this.db.get<AccountRow>('SELECT * FROM accounts WHERE id=?', id); if (!a || a.pw_hash !== pwHash) throw FAULT.credentials(); if (better) this.db.run('UPDATE accounts SET pw_hash=? WHERE id=?', better, id);
      const ended = this.open(id, tokenHash, device); return { ...this.info(id), ended };
    });
  }
  private open(id: number, tokenHash: string, device: string): number[] {
    const t = this.now(); this.db.run('INSERT INTO sessions (public_id,token_hash,account_id,device,created_at,last_seen_at,expires_at) VALUES (?,?,?,?,?,?,?)', randomBytes(9).toString('base64url'), tokenHash, id, device, t, t, t + SESSION);
    this.db.run('UPDATE accounts SET last_seen_at=? WHERE id=?', t, id); return this.end('account_id=? AND id NOT IN (SELECT id FROM sessions WHERE account_id=? ORDER BY last_seen_at DESC, id DESC LIMIT ?)', id, id, DEVICES);
  }
  private end(where: string, ...a: (string | number)[]): number[] { return this.db.all<{ id: number }>(`DELETE FROM sessions WHERE ${where} RETURNING id`, ...a).map((r) => r.id); }
  session(tokenHash: string): (Login & { renewed: boolean }) | null {
    const t = this.now(), s = this.db.get<{ id: number; account_id: number; last_seen_at: number; expires_at: number; public_id: string; name: string }>('SELECT s.id, s.account_id, s.last_seen_at, s.expires_at, a.public_id, a.name FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=?', tokenHash);
    if (!s || s.expires_at <= t) return null; const renewed = t - s.last_seen_at >= TOUCH;
    if (renewed) this.db.tx(() => { this.db.run('UPDATE sessions SET last_seen_at=?, expires_at=? WHERE id=?', t, t + SESSION, s.id); this.db.run('UPDATE accounts SET last_seen_at=? WHERE id=?', t, s.account_id); });
    return { accountId: s.account_id, publicId: s.public_id, name: s.name, sessionId: s.id, renewed };
  }
  logout(sessionId: number): Ended { return { ended: this.end('id=?', sessionId) }; }
  logoutOthers(accountId: number, sessionId: number): Ended { return { ended: this.end('account_id=? AND id<>?', accountId, sessionId) }; }
  setPassword(accountId: number, oldHash: string, pwHash: string, keep: number): Ended {
    return this.db.tx(() => { if (!this.db.run('UPDATE accounts SET pw_hash=?, pw_changed_at=? WHERE id=? AND pw_hash=?', pwHash, this.now(), accountId, oldHash).changes) throw FAULT.credentials(); return this.logoutOthers(accountId, keep); });
  }
  /** Löst den Code ein: neues Passwort, neuer Code, alle Geräte abgemeldet, dieses neu angemeldet. Ein Code gilt genau einmal. */
  recover(accountId: number, oldRecovery: string, pwHash: string, recovery: string, tokenHash: string, device: string): AccountInfo & Ended {
    return this.db.tx(() => {
      if (!this.db.run('UPDATE accounts SET pw_hash=?, recovery_hash=?, pw_changed_at=? WHERE id=? AND recovery_hash=?', pwHash, recovery, this.now(), accountId, oldRecovery).changes) throw FAULT.recovery();
      const ended = this.end('account_id=?', accountId); this.open(accountId, tokenHash, device); return { ...this.info(accountId), ended };
    });
  }
  setRecovery(accountId: number, pwHash: string | null, recovery: string) { const r = pwHash === null ? this.db.run('UPDATE accounts SET recovery_hash=? WHERE id=?', recovery, accountId) : this.db.run('UPDATE accounts SET recovery_hash=? WHERE id=? AND pw_hash=?', recovery, accountId, pwHash); if (!r.changes) throw FAULT.credentials(); }
  remove(accountId: number, pwHash: string): Ended { return this.db.tx(() => { const ended = this.db.all<{ id: number }>('SELECT id FROM sessions WHERE account_id=?', accountId).map((s) => s.id); if (!this.db.run('DELETE FROM accounts WHERE id=? AND pw_hash=?', accountId, pwHash).changes) throw FAULT.credentials(); this.db.run('DELETE FROM runs WHERE id NOT IN (SELECT run_id FROM run_results)'); return { ended }; }); }
  devices(accountId: number, current: number): DeviceInfo[] { return this.db.all<{ id: number; public_id: string; device: string; created_at: number; last_seen_at: number }>('SELECT * FROM sessions WHERE account_id=? AND expires_at>? ORDER BY last_seen_at DESC, id DESC', accountId, this.now()).map((s) => ({ id: s.public_id, label: s.device, createdAt: s.created_at, lastSeen: s.last_seen_at, current: s.id === current })); }
  /**
   * Abrechnungen, die lange niemand abholte, gelten als gesehen: Fort ist nur die Tafel, die Beute steht seit der Buchung im Stand (`rev`). Von einer übernommenen Mission
   * bleibt der leere Eintrag stehen. An ihm erkennt der Dienst sie wieder, sonst rechnete ein Browser, der erst danach fragt, dieselbe Mission noch einmal ab.
   */
  private unread(before: number) {
    this.db.run(`UPDATE run_results SET seen=1, summary=CASE WHEN run_id GLOB 's-*' THEN NULL ELSE summary END WHERE state='booked' AND seen=0
      AND run_id IN (SELECT id FROM runs WHERE ended_at<=?) AND rev<=(SELECT save_rev FROM accounts WHERE id=run_results.account_id)`, before);
  }
  /** Tägliches Aufräumen: abgelaufene Anmeldungen und alte, gesehene Abrechnungen */
  sweep() { const t = this.now(); return this.db.tx(() => { const sessions = this.end('expires_at<=?', t).length; this.unread(t - UNSEEN_DAYS * DAY); this.db.run("DELETE FROM runs WHERE started_at<? AND id NOT IN (SELECT run_id FROM run_results WHERE state='open' OR seen=0 OR summary IS NULL)", t - 30 * DAY); this.db.run('DELETE FROM rooms WHERE until<=?', t); return { sessions }; }); }
  /** Neue Konten der letzten 24 Stunden; ein gelöschtes zählt nicht mehr */ recent() { return this.db.get<{ n: number }>('SELECT count(*) n FROM accounts WHERE created_at>?', this.now() - DAY)!.n; }
  count() { return this.db.get<{ n: number }>('SELECT count(*) n FROM accounts')!.n; }
}
