import { rmSync } from 'node:fs';
import { open, seal } from '../../src/meta/saving/envelope';
import { stampFormat } from '../../src/meta/saving/format';
import type { Accounts } from '../worker/accounts';
import type { Db } from '../worker/db';
import { type Saves, checkEnvelope } from '../worker/saves';

interface Half { db: Db; saves: Saves; accounts: Accounts }
/** So beginnt die öffentliche Kennung eines Testspielers: Im Browser liegt sein Stand damit neben dem echten, nie an dessen Stelle. */ export const PROBE_ID = 'probe-';
/**
 * Testspieler. Zu jedem Konto, das die Testfassung spielt, gibt es in einer eigenen Datenbank ein Ebenbild mit der negativen Kontonummer. Es hat kein Passwort und keine Anmeldung; hinein kommt nur, wer am echten Konto angemeldet und zugelassen ist.
 * Sein Spielstand beginnt als Kopie des echten. Zurück führt kein Weg.
 */
export class ProbePeople {
  constructor(private main: Half, private probe: () => Half) {}
  /** Legt das Ebenbild an, falls es fehlt, samt Kopie des Stands, und befreundet alle Testspieler miteinander. Liefert öffentliche Kennung und Name. */
  enter(id: number): { accountId: number; publicId: string; name: string } {
    const a = this.main.db.get<{ public_id: string; name: string; name_key: string }>('SELECT public_id, name, name_key FROM accounts WHERE id=?', id)!, { db } = this.probe(), me = -id, publicId = `${PROBE_ID}${db.line}-${a.public_id}`, t = Date.now();
    if (!db.get('SELECT 1 x FROM accounts WHERE id=?', me)) {
      db.tx(() => {
        db.run("INSERT INTO accounts (id,public_id,name,name_key,pw_hash,recovery_hash,created_at,pw_changed_at,last_seen_at) VALUES (?,?,?,?,'gesperrt','gesperrt',?,?,?)", me, publicId, a.name, a.name_key, t, t, t);
        for (const o of db.all<{ id: number }>('SELECT id FROM accounts WHERE id<>?', me)) db.run('INSERT INTO friendships (a,b,asked_by,since) VALUES (?,?,NULL,?) ON CONFLICT DO NOTHING', Math.min(me, o.id), Math.max(me, o.id), t);
      }); this.copy(id);
    } return { accountId: me, publicId, name: a.name };
  }
  /** Holt den echten Spielstand neu als Kopie; der bisherige Teststand bleibt als ältere Fassung. false = es gibt keinen */
  copy(id: number): boolean {
    const rev = this.main.saves.rev(id); if (!rev) return false; const { saves } = this.probe(), me = -id, bytes = this.main.saves.read(id).bytes, h = open(new TextDecoder().decode(bytes)); if (h.state === 'broken') return false;
    const { profile } = checkEnvelope(bytes); delete profile.openRun; /* der läuft im echten Spiel */ const t = Date.now(); saves.store(me, checkEnvelope(Buffer.from(seal(stampFormat(profile), t, saves.mark(me), t))), 'restore', null, 'choice'); return true;
  }
  forget(id: number) { this.probe().db.run('DELETE FROM accounts WHERE id=?', -id); }
  /** Der Test ist zu Ende: Alle Teststände verschwinden. */ wipe(path: string) { for (const e of ['', '-wal', '-shm', '-journal']) rmSync(path + e, { force: true }); }
}
