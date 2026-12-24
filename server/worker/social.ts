import type { SaveBrief } from '../../src/contracts/net';
import { SOCIAL, type PlayerCard, type ReportReason, type SocialErrorCode } from '../../src/contracts/social';
import { nameKey } from '../auth/names';
import { FAULT } from '../fault';
import type { Db } from './db';

const DAY = 864e5, /** so lange liegt eine Meldung beim Betreiber */ REPORT_DAYS = 30, /** Meldungen eines Kontos am Tag */ REPORTS = 10, /** Zeilen je Meldung */ LINES = 10, PAGE = 30;
/** So lange (ms) liegen Zeilen für eine Meldung bereit: aus Umgebung und Gruppe, und aus einem Verlauf, den Blockieren oder Trennen beendete */ export const EVIDENCE_MS = 1_800_000;

/** Ein anderes Konto; `id` ist die innere Nummer und verlässt den Dienst nie */
export interface Other { id: number; publicId: string; name: string }
/** dazu der stärkste gespeicherte Charakter, für Freunde, die gerade nicht da sind */
export interface OtherHero extends Other { hero: PlayerCard['hero'] }
export interface StoredFriend extends OtherHero { lastSeen: number; unread: number }
/** Alles, was ein Konto mit anderen verbindet */
export interface StoredSocial {
  friends: StoredFriend[]; /** ohne Blockierte: Deren Anfragen bleiben unsichtbar liegen */ incoming: OtherHero[]; outgoing: OtherHero[]; blocked: Other[];
  /** innere Nummern derer, die dieses Konto blockiert haben. Nur zum Zustellen, der Spieler erfährt es nie. */ blockedBy: number[]; /** Schreibverbot bis (ms), 0 = keines */ mutedUntil: number;
}
/** `other` steht auch bei manchen Ablehnungen dabei, wenn beide Seiten neu geladen werden müssen */
export type Outcome = { ok: true; other: Other; /** gegenseitige Anfrage: gleich befreundet */ friends?: boolean } | { ok: false; code: SocialErrorCode };
export interface StoredLine { id: number; from: number; text: string; at: number }
export interface ReportLine { at: number; ch: string; text: string }
export interface ReportRow { id: number; at: number; name: string; by: string; reason: string; lines: ReportLine[]; /** Meldungen gegen dieses Konto insgesamt */ total: number; mutedUntil: number }

type Row = { id: number; public_id: string; name: string; brief: string | null };
const no = (code: SocialErrorCode): Outcome => ({ ok: false, code }), OTHER = 'o.id, o.public_id, o.name', BRIEF = '(SELECT s.brief FROM saves s WHERE s.account_id=o.id AND s.rev=o.save_rev) brief';
const other = (r: Pick<Row, 'id' | 'public_id' | 'name'>): Other => ({ id: r.id, publicId: r.public_id, name: r.name });
const withHero = (r: Row): OtherHero => { const c = r.brief ? (JSON.parse(r.brief) as SaveBrief).characters.reduce<PlayerCard['hero']>((best, x) => (!best || x.level > best.level ? { name: x.name, classId: x.classId, level: x.level } : best), null) : null; return { ...other(r), hero: c }; };

/** Freundschaften, Blockierungen, Nachrichten unter Freunden, Meldungen, Schreibverbote. Läuft im Helferfaden; jeder Auftrag ist in sich abgeschlossen. */
export class Social {
  /** `Leser>Verfasser` → was von einem beendeten Verlauf noch eine Meldung belegen kann. Nur im Speicher; zu sehen bekommt es kein Spieler mehr. */ private ended = new Map<string, { at: number; lines: ReportLine[] }>();
  constructor(private db: Db, private now: () => number = Date.now) {}

  // ------------------------------------------------------------ Nachschlagen
  private byPublic(publicId: string) { const r = this.db.get<Row>('SELECT id, public_id, name FROM accounts WHERE public_id=?', publicId); return r ? other(r) : null; }
  private byName(name: string) { const r = this.db.get<Row>('SELECT id, public_id, name FROM accounts WHERE name_key=?', nameKey(name)); return r ? other(r) : null; }
  private pair(x: number, y: number): [number, number] { return x < y ? [x, y] : [y, x]; }
  private bond(x: number, y: number) { return this.db.get<{ asked_by: number | null; read_a: number; read_b: number }>('SELECT asked_by, read_a, read_b FROM friendships WHERE a=? AND b=?', ...this.pair(x, y)); }
  private blocks(by: number, whom: number) { return !!this.db.get('SELECT 1 FROM blocks WHERE account_id=? AND other_id=?', by, whom); }
  private count(sql: string, ...a: number[]) { return this.db.get<{ n: number }>(`SELECT count(*) n FROM ${sql}`, ...a)!.n; }
  private friendCount(id: number) { return this.count('friendships WHERE (a=?1 OR b=?1) AND asked_by IS NULL', id); }
  private asked(id: number) { return this.count('friendships WHERE (a=?1 OR b=?1) AND asked_by=?1', id); }
  /** Unbeantwortetes verfällt, sonst blieben die Plätze beider Seiten auf Dauer belegt. */
  private lapse(...ids: number[]) { for (const id of ids) this.db.run('DELETE FROM friendships WHERE (a=?1 OR b=?1) AND asked_by IS NOT NULL AND since<=?2', id, this.now() - SOCIAL.requestDays * DAY); }
  /** Sind alle Plätze belegt, weicht die älteste Anfrage der neuen. Verborgene zählen für sich: Wen jemand blockiert hat, der verdrängt dort niemanden. */
  private makeRoom(to: number, hidden: boolean) {
    const l = this.db.all<{ a: number; b: number }>(`SELECT a, b FROM friendships f WHERE (a=?1 OR b=?1) AND asked_by<>?1 AND EXISTS (SELECT 1 FROM blocks k WHERE k.account_id=?1 AND k.other_id=f.asked_by)=?2 ORDER BY since DESC, rowid DESC LIMIT -1 OFFSET ?3`, to, Number(hidden), SOCIAL.requests - 1);
    for (const r of l) this.db.run('DELETE FROM friendships WHERE a=? AND b=?', r.a, r.b);
  }

  load(id: number): StoredSocial {
    const since = this.now() - SOCIAL.dmDays * DAY, mute = this.db.get<{ until: number }>('SELECT until FROM mutes WHERE account_id=? AND until>?', id, this.now());
    const list = this.db.all<Row & { asked_by: number | null; seen: number; unread: number; hidden: number }>(
      `SELECT ${OTHER}, ${BRIEF}, f.asked_by, o.last_seen_at seen, EXISTS (SELECT 1 FROM blocks k WHERE k.account_id=?1 AND k.other_id=o.id) hidden,
        (SELECT count(*) FROM messages m WHERE m.a=f.a AND m.b=f.b AND m.from_id<>?1 AND m.id>CASE WHEN f.a=?1 THEN f.read_a ELSE f.read_b END AND m.sent_at>?2) unread
       FROM friendships f JOIN accounts o ON o.id=CASE WHEN f.a=?1 THEN f.b ELSE f.a END WHERE (f.a=?1 OR f.b=?1) AND (f.asked_by IS NULL OR f.since>?3) ORDER BY o.name_key`, id, since, this.now() - SOCIAL.requestDays * DAY);
    return {
      friends: list.filter((r) => r.asked_by === null).map((r) => ({ ...withHero(r), lastSeen: r.seen, unread: r.unread })), incoming: list.filter((r) => r.asked_by === r.id && !r.hidden).map(withHero), outgoing: list.filter((r) => r.asked_by === id).map(withHero),
      blocked: this.db.all<Row>(`SELECT ${OTHER} FROM blocks k JOIN accounts o ON o.id=k.other_id WHERE k.account_id=? ORDER BY o.name_key`, id).map(other), blockedBy: this.db.all<{ account_id: number }>('SELECT account_id FROM blocks WHERE other_id=?', id).map((r) => r.account_id), mutedUntil: mute?.until ?? 0,
    };
  }
  /** Zuletzt online: beim Ende der Leitung */
  seen(id: number) { this.db.run('UPDATE accounts SET last_seen_at=? WHERE id=?', this.now(), id); }

  // ------------------------------------------------------------ Freundschaft
  /**
   * Anfrage. Wer blockiert ist, merkt davon nichts: Seine Anfrage wird wie jede andere abgelegt, nur sieht der andere sie nicht.
   * Hat der andere selbst schon gefragt, sind beide sofort befreundet.
   */
  ask(id: number, who: { id?: string; name?: string }): Outcome {
    return this.db.tx(() => {
      const o = who.id !== undefined ? this.byPublic(who.id) : who.name !== undefined ? this.byName(who.name) : null; if (!o) return no('not_found'); if (o.id === id) return no('self'); if (this.blocks(id, o.id)) return no('blocked');
      this.lapse(id, o.id); const have = this.bond(id, o.id); if (have) { if (have.asked_by === null || have.asked_by === id) return no('already'); return this.befriend(id, o); }
      if (this.friendCount(id) >= SOCIAL.friends || this.asked(id) >= SOCIAL.requests) return no('limit'); this.makeRoom(o.id, this.blocks(o.id, id));
      const [a, b] = this.pair(id, o.id); this.db.run('INSERT INTO friendships (a,b,asked_by,since) VALUES (?,?,?,?)', a, b, id, this.now()); return { ok: true, other: o };
    });
  }
  private befriend(id: number, o: Other): Outcome {
    if (this.friendCount(id) >= SOCIAL.friends || this.friendCount(o.id) >= SOCIAL.friends) return no('limit'); const [a, b] = this.pair(id, o.id);
    this.db.run('UPDATE friendships SET asked_by=NULL, since=? WHERE a=? AND b=?', this.now(), a, b); return { ok: true, other: o, friends: true };
  }
  answer(id: number, publicId: string, yes: boolean): Outcome {
    return this.db.tx(() => {
      const o = this.byPublic(publicId), have = o && this.bond(id, o.id); if (!o || !have || have.asked_by !== o.id || this.blocks(id, o.id)) return no('not_found');
      if (yes) return this.befriend(id, o); this.part(id, o.id); return { ok: true, other: o };
    });
  }
  /** Nimmt die eigene Anfrage zurück oder beendet die Freundschaft; ihr Verlauf verschwindet mit. */
  drop(id: number, publicId: string, what: 'cancel' | 'remove'): Outcome {
    return this.db.tx(() => { const o = this.byPublic(publicId), have = o && this.bond(id, o.id); if (!o || !have || have.asked_by !== (what === 'cancel' ? id : null)) return no('not_found'); this.part(id, o.id); return { ok: true, other: o }; });
  }
  private part(x: number, y: number) {
    const p = this.pair(x, y); this.tidy(); for (const [me, by] of [[x, y], [y, x]] as const) { const lines = this.written(me, by); if (lines.length) this.ended.set(`${me}>${by}`, { at: this.now(), lines }); }
    this.db.run('DELETE FROM friendships WHERE a=? AND b=?', ...p); this.db.run('DELETE FROM messages WHERE a=? AND b=?', ...p);
  }
  /** die letzten Zeilen, die `me` von `by` unter Freunden bekam */
  private written(me: number, by: number): ReportLine[] { return this.db.all<{ text: string; sent_at: number }>('SELECT text, sent_at FROM messages WHERE a=? AND b=? AND from_id=? ORDER BY id DESC LIMIT ?', ...this.pair(me, by), by, LINES).map((m) => ({ at: m.sent_at, ch: 'friend', text: m.text })); }
  private tidy() { const old = this.now() - EVIDENCE_MS; for (const [k, e] of this.ended) if (e.at <= old) this.ended.delete(k); }
  /** Konto gelöscht */
  forget(id: number) { for (const k of this.ended.keys()) if (k.split('>').includes(String(id))) this.ended.delete(k); }
  block(id: number, publicId: string, on: boolean): Outcome {
    return this.db.tx(() => {
      const o = this.byPublic(publicId); if (!o) return no('not_found'); if (o.id === id) return no('self'); if (!on) return this.db.run('DELETE FROM blocks WHERE account_id=? AND other_id=?', id, o.id).changes ? { ok: true, other: o } : no('not_found');
      if (this.blocks(id, o.id)) return no('already'); if (this.count('blocks WHERE account_id=?', id) >= SOCIAL.blocked) return no('limit');
      this.db.run('INSERT INTO blocks (account_id,other_id,created_at) VALUES (?,?,?)', id, o.id, this.now()); this.part(id, o.id); return { ok: true, other: o };
    });
  }

  // ------------------------------------------------------------ Nachrichten unter Freunden
  say(id: number, publicId: string, text: string): { ok: true; other: Other; line: StoredLine } | { ok: false; code: SocialErrorCode } {
    return this.db.tx(() => {
      const o = this.byPublic(publicId), have = o && this.bond(id, o.id); if (!o || !have || have.asked_by !== null) return { ok: false, code: 'not_found' }; const [a, b] = this.pair(id, o.id), at = this.now();
      const r = this.db.run('INSERT INTO messages (a,b,from_id,text,sent_at) VALUES (?,?,?,?,?)', a, b, id, text, at); this.db.run('DELETE FROM messages WHERE a=?1 AND b=?2 AND id<=(SELECT id FROM messages WHERE a=?1 AND b=?2 ORDER BY id DESC LIMIT 1 OFFSET ?3)', a, b, SOCIAL.dmKeep);
      return { ok: true, other: o, line: { id: r.id, from: id, text, at } };
    });
  }
  /** Seite vor der Uhrzeit `before`, älteste zuerst */
  history(id: number, publicId: string, before?: number): { other: Other; lines: StoredLine[]; more: boolean } | null {
    const o = this.byPublic(publicId), have = o && this.bond(id, o.id); if (!o || !have || have.asked_by !== null) return null; const [a, b] = this.pair(id, o.id);
    const l = this.db.all<{ id: number; from_id: number; text: string; sent_at: number }>('SELECT id, from_id, text, sent_at FROM messages WHERE a=? AND b=? AND sent_at<? AND sent_at>? ORDER BY id DESC LIMIT ?', a, b, before ?? Number.MAX_SAFE_INTEGER, this.now() - SOCIAL.dmDays * DAY, PAGE + 1);
    return { other: o, lines: l.slice(0, PAGE).reverse().map((m) => ({ id: m.id, from: m.from_id, text: m.text, at: m.sent_at })), more: l.length > PAGE };
  }
  read(id: number, publicId: string) { const o = this.byPublic(publicId); if (!o) return; const [a, b] = this.pair(id, o.id); this.db.run(`UPDATE friendships SET ${a === id ? 'read_a' : 'read_b'}=coalesce((SELECT max(id) FROM messages WHERE a=?1 AND b=?2),0) WHERE a=?1 AND b=?2 AND asked_by IS NULL`, a, b); }

  // ------------------------------------------------------------ Melden, Schreibverbot
  /** `lines`: was der Meldende zuletzt vom Gemeldeten gelesen hat. Nachrichten unter Freunden kommen dazu, auch wenn die Freundschaft gerade erst endete. */
  report(id: number, publicId: string, reason: ReportReason, lines: ReportLine[]): Outcome {
    return this.db.tx(() => {
      const o = this.byPublic(publicId); if (!o) return no('not_found'); if (o.id === id) return no('self'); const day = this.now() - DAY; if (this.count('reports WHERE reporter_id=? AND created_at>?', id, day) >= REPORTS) return no('too_fast');
      this.tidy(); const all = [...lines, ...this.written(id, o.id), ...(this.ended.get(`${id}>${o.id}`)?.lines ?? [])].sort((x, y) => x.at - y.at).slice(-LINES); this.db.run('INSERT INTO reports (reporter_id,account_id,reason,lines,created_at) VALUES (?,?,?,?,?)', id, o.id, reason, JSON.stringify(all), this.now()); return { ok: true, other: o };
    });
  }
  reports(most = 50): ReportRow[] {
    return this.db.all<{ id: number; created_at: number; name: string; by: string; reason: string; lines: string; total: number; until: number | null }>(
      `SELECT r.id, r.created_at, o.name, b.name AS "by", r.reason, r.lines, (SELECT count(*) FROM reports x WHERE x.account_id=r.account_id) total, (SELECT m.until FROM mutes m WHERE m.account_id=r.account_id AND m.until>?) until
       FROM reports r JOIN accounts o ON o.id=r.account_id JOIN accounts b ON b.id=r.reporter_id ORDER BY r.id DESC LIMIT ?`, this.now(), Math.max(1, Math.min(500, Math.floor(most) || 50)))
      .map((r) => ({ id: r.id, at: r.created_at, name: r.name, by: r.by, reason: r.reason, lines: JSON.parse(r.lines) as ReportLine[], total: r.total, mutedUntil: r.until ?? 0 }));
  }
  /** `hours` 0 hebt das Schreibverbot auf */
  mute(name: string, hours: number): { id: number; until: number } {
    const o = this.byName(name); if (!o) throw FAULT.missing(); const until = hours > 0 ? this.now() + hours * 36e5 : 0;
    if (until) this.db.run('INSERT INTO mutes (account_id,until,created_at) VALUES (?1,?2,?3) ON CONFLICT(account_id) DO UPDATE SET until=excluded.until', o.id, until, this.now()); else this.db.run('DELETE FROM mutes WHERE account_id=?', o.id); return { id: o.id, until };
  }
  /** Tägliches Aufräumen */
  sweep() { const t = this.now(); this.tidy(); this.db.tx(() => { this.db.run('DELETE FROM friendships WHERE asked_by IS NOT NULL AND since<=?', t - SOCIAL.requestDays * DAY); this.db.run('DELETE FROM messages WHERE sent_at<=?', t - SOCIAL.dmDays * DAY); this.db.run('DELETE FROM reports WHERE created_at<=?', t - REPORT_DAYS * DAY); this.db.run('DELETE FROM mutes WHERE until<=?', t); }); }
}
