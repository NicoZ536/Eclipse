import type { DevDoc, DevDocKind } from '../../src/contracts/dev';
import { DEV_LIMITS } from '../../src/contracts/dev';
import { DEV_NAME } from '../auth/dev';
import { FAULT } from '../fault';
import type { Db } from './db';

/** 4: Entwicklerrolle und die Dokumente des Editors. `slot` lässt nur eine Zeile zu: Es gibt höchstens einen Entwickler. */
export const DEV_STEP = `CREATE TABLE developer (slot INTEGER PRIMARY KEY CHECK (slot = 1), account_id INTEGER NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE, since INTEGER NOT NULL) STRICT;
   CREATE TABLE dev_docs (
     account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, id TEXT NOT NULL, rev INTEGER NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, bytes INTEGER NOT NULL, body BLOB NOT NULL, saved_at INTEGER NOT NULL,
     PRIMARY KEY (account_id, id, rev)) STRICT;`;

interface Row { id: string; rev: number; kind: string; name: string; bytes: number; saved_at: number }
const brief = (r: Row): DevDoc => ({ id: r.id, rev: r.rev, kind: r.kind as DevDocKind, name: r.name, bytes: r.bytes, savedAt: r.saved_at });
/** Rolle und Ablage des Editors. Jede Methode mit Zugriff auf Dokumente prüft die Rolle selbst noch einmal. */
export class Dev {
  constructor(private db: Db, private now: () => number = Date.now) {}
  /** Trägt dieses Konto die Rolle, und heißt es noch immer genau so? */
  is(accountId: number): boolean { return !!this.db.get('SELECT 1 FROM developer d JOIN accounts a ON a.id=d.account_id WHERE d.slot=1 AND d.account_id=? AND a.name=?', accountId, DEV_NAME); }
  private own(accountId: number) { if (!this.is(accountId)) throw FAULT.missing(); }
  /** Vergibt oder entzieht die Rolle. Vergeben wird sie nur an das vorhandene Konto mit genau diesem Namen. */
  grant(on: boolean): { name: string; since: number } | null {
    return this.db.tx(() => {
      this.db.run('DELETE FROM developer'); if (!on) return null; const a = this.db.get<{ id: number }>('SELECT id FROM accounts WHERE name=?', DEV_NAME); if (!a) throw FAULT.missing(); const t = this.now();
      this.db.run('INSERT INTO developer (slot,account_id,since) VALUES (1,?,?)', a.id, t); return { name: DEV_NAME, since: t };
    });
  }
  /** Stand der Rolle für die Steuerung auf dem Server */
  role(): { account: boolean; createdAt: number; granted: boolean } { const a = this.db.get<{ id: number; created_at: number }>('SELECT id, created_at FROM accounts WHERE name=?', DEV_NAME); return { account: !!a, createdAt: a?.created_at ?? 0, granted: !!a && this.is(a.id) }; }

  list(accountId: number): DevDoc[] { this.own(accountId); return this.db.all<Row>('SELECT id, rev, kind, name, bytes, saved_at FROM dev_docs d WHERE account_id=? AND rev=(SELECT max(rev) FROM dev_docs WHERE account_id=d.account_id AND id=d.id) ORDER BY saved_at DESC, id', accountId).map(brief); }
  revs(accountId: number, id: string): DevDoc[] { this.own(accountId); return this.db.all<Row>('SELECT id, rev, kind, name, bytes, saved_at FROM dev_docs WHERE account_id=? AND id=? ORDER BY rev DESC', accountId, id).map(brief); }
  read(accountId: number, id: string, rev?: number): DevDoc & { body: Uint8Array } {
    this.own(accountId); const r = this.db.get<Row & { body: Uint8Array }>(`SELECT * FROM dev_docs WHERE account_id=? AND id=? ${rev === undefined ? 'ORDER BY rev DESC LIMIT 1' : 'AND rev=?'}`, ...(rev === undefined ? [accountId, id] : [accountId, id, rev]));
    if (!r) throw FAULT.missing(); return { ...brief(r), body: r.body };
  }
  /** `base`: Fassung, auf der die Änderung beruht (0 = neu). Eine andere bedeutet, dass ein zweites Fenster inzwischen gesichert hat. */
  put(accountId: number, id: string, base: number, kind: DevDocKind, name: string, body: Uint8Array): DevDoc {
    this.own(accountId);
    return this.db.tx(() => {
      const have = this.db.get<{ rev: number | null }>('SELECT max(rev) rev FROM dev_docs WHERE account_id=? AND id=?', accountId, id)?.rev ?? 0; if (have !== base) throw FAULT.conflict(null);
      const t = this.now(), rev = have + 1; this.db.run('INSERT INTO dev_docs (account_id,id,rev,kind,name,bytes,body,saved_at) VALUES (?,?,?,?,?,?,?,?)', accountId, id, rev, kind, name, body.byteLength, body, t);
      this.db.run('DELETE FROM dev_docs WHERE account_id=? AND id=? AND rev<=?', accountId, id, rev - DEV_LIMITS.revs);
      // Alte Fassungen weichen zuerst; reicht auch das nicht, wird nichts gespeichert und nichts Aktuelles gelöscht.
      const used = () => this.db.get<{ n: number | null }>('SELECT sum(bytes) n FROM dev_docs WHERE account_id=?', accountId)!.n ?? 0;
      while (used() > DEV_LIMITS.totalBytes) { const old = this.db.get<{ id: string; rev: number }>('SELECT id, rev FROM dev_docs d WHERE account_id=? AND rev<(SELECT max(rev) FROM dev_docs WHERE account_id=d.account_id AND id=d.id) ORDER BY saved_at, rev LIMIT 1', accountId); if (!old) throw FAULT.large(); this.db.run('DELETE FROM dev_docs WHERE account_id=? AND id=? AND rev=?', accountId, old.id, old.rev); }
      return { id, rev, kind, name, bytes: body.byteLength, savedAt: t };
    });
  }
  drop(accountId: number, id: string): void { this.own(accountId); if (!this.db.run('DELETE FROM dev_docs WHERE account_id=? AND id=?', accountId, id).changes) throw FAULT.missing(); }
}
