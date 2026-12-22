import type { ApiRoutes } from '../../src/contracts/net';
import { checkName, checkPassword, cleanName, nameKey, normalPassword } from '../auth/names';
import { Gate, checkHash, cleanCode, dummyHash, hashPassword, newRecoveryCode, newToken, outdated, recoveryHash, sha256 } from '../auth/password';
import { Backoff, type Clock, Window } from '../auth/throttle';
import { FAULT } from '../fault';
import { Answer, type Ctx, type Route } from '../http';
import type { Helper } from '../worker/jobs';

export interface AccountDeps { helper: Helper; /** neue Konten erlaubt */ registration(): boolean; /** Sitzungen sind beendet: Raumverbindungen trennen */ ended(ids: number[]): void; now?: Clock }
type In<K extends keyof ApiRoutes> = ApiRoutes[K]['in']; type Out<K extends keyof ApiRoutes> = ApiRoutes[K]['out'];
const HOUR = 36e5;

export function accountRoutes(d: AccountDeps): [string, Route][] {
  const { helper } = d, now = d.now ?? Date.now, gate = new Gate(), dummy = dummyHash();
  const byName = new Backoff(5, 30_000, 15 * 60_000, now), byAddress = new Window(20, 15 * 60_000, now), recoverName = new Window(5, HOUR, now), recoverAddress = new Window(10, HOUR, now), registerAddress = new Window(5, HOUR, now);
  const patience = (...waits: number[]) => { const w = Math.max(...waits); if (w > 0) throw FAULT.tooMany(w); };
  /**
   * Prüft ein Passwort. Gezählt wird vor der langen Berechnung, sonst liefen viele gleichzeitige Versuche an der Drosselung vorbei. Unbekannte Namen
   * durchlaufen dieselbe Berechnung und dieselbe Zählung: Antwort und Dauer verraten nicht, ob es den Namen gibt.
   */
  async function prove(c: Ctx, key: string, password: unknown, find: () => ReturnType<Helper['credentials']>) {
    const k = sha256(key); patience(byName.wait(k), byAddress.wait(c.sender)); byName.hit(k); byAddress.hit(c.sender); const pw = normalPassword(password);
    const a = await find(); let good: boolean; try { good = await gate.run(c.sender, () => checkHash(pw, a?.pwHash ?? dummy)); } catch (e) { byAddress.undo(c.sender); throw e; }
    if (!a || !good) throw FAULT.credentials(); byName.clear(k); byAddress.undo(c.sender); return { ...a, pw };
  }
  const own = async (c: Ctx, password: unknown) => { const l = await c.login(), a = await prove(c, nameKey(l.name), password, () => helper.credentials({ id: l.accountId })); return { l, a }; };

  return [
    ['GET account', async (c): Promise<Out<'GET account'>> => helper.info((await c.login()).accountId)],
    ['POST register', async (c) => {
      const b = await c.json<In<'POST register'>>(); if (!d.registration()) throw FAULT.closed(); const name = checkName(cleanName(b.name)), pw = checkPassword(b.password, name); patience(registerAddress.wait(c.sender));
      if (await helper.taken(name)) { patience(byAddress.wait(c.sender)); byAddress.hit(c.sender); throw FAULT.taken(); } registerAddress.hit(c.sender);
      try {
        const hash = await gate.run(c.sender, () => hashPassword(pw)), code = newRecoveryCode(), token = newToken(), id = await helper.create(name, hash, recoveryHash(code)), { ended: _e, ...account } = await helper.login(id, hash, sha256(token), c.device); c.setToken(token); c.note({ neu: id });
        return new Answer({ status: 201, body: { account, recoveryCode: code } satisfies Out<'POST register'> });
      } catch (e) { registerAddress.undo(c.sender); throw e; }
    }],
    ['POST login', async (c): Promise<Out<'POST login'>> => {
      const b = await c.json<In<'POST login'>>(), name = cleanName(b.name), a = await prove(c, nameKey(name), b.password, () => helper.credentials({ name })), token = newToken();
      const better = outdated(a.pwHash) ? await gate.run(c.sender, () => hashPassword(a.pw)) : undefined, { ended, ...account } = await helper.login(a.id, a.pwHash, sha256(token), c.device, better); d.ended(ended); c.setToken(token); c.note({ an: a.id }); return { account };
    }],
    ['POST recover', async (c): Promise<Out<'POST recover'>> => {
      const b = await c.json<In<'POST recover'>>(), name = cleanName(b.name), k = sha256(nameKey(name)); patience(recoverName.wait(k), recoverAddress.wait(c.sender)); const pw = checkPassword(b.password, name); recoverName.hit(k); recoverAddress.hit(c.sender);
      const a = await helper.credentials({ name }), given = recoveryHash(cleanCode(b.code)); // 100 Bit Zufall: ein schneller Hash genügt, verglichen werden nur Hashes
      const hash = await gate.run(c.sender, () => hashPassword(pw)); if (!a || a.recoveryHash !== given) throw FAULT.recovery();
      const code = newRecoveryCode(), token = newToken(), { ended, ...account } = await helper.recover(a.id, given, hash, recoveryHash(code), sha256(token), c.device); d.ended(ended); byName.clear(k); c.setToken(token); c.note({ an: a.id }); return { account, recoveryCode: code };
    }],
    ['POST logout', async (c) => { const l = await c.login().catch(() => null); if (l) d.ended((await helper.logout(l.sessionId)).ended); c.setToken(null); return undefined; }],
    ['POST logout-all', async (c): Promise<Out<'POST logout-all'>> => { const l = await c.login(), { ended } = await helper.logoutOthers(l.accountId, l.sessionId); d.ended(ended); return { ended: ended.length }; }],
    ['POST password', async (c) => {
      const b = await c.json<In<'POST password'>>(), { l, a } = await own(c, b.current), pw = checkPassword(b.next, l.name), hash = await gate.run(c.sender, () => hashPassword(pw)); d.ended((await helper.setPassword(l.accountId, a.pwHash, hash, l.sessionId)).ended); return undefined;
    }],
    ['POST recovery-code', async (c): Promise<Out<'POST recovery-code'>> => { const b = await c.json<In<'POST recovery-code'>>(), { l, a } = await own(c, b.password), code = newRecoveryCode(); await helper.setRecovery(l.accountId, a.pwHash, recoveryHash(code)); return { recoveryCode: code }; }],
    ['POST delete-account', async (c) => { const b = await c.json<In<'POST delete-account'>>(), { l, a } = await own(c, b.password); d.ended((await helper.remove(l.accountId, a.pwHash)).ended); c.setToken(null); return undefined; }],
    ['GET devices', async (c): Promise<Out<'GET devices'>> => { const l = await c.login(); return helper.devices(l.accountId, l.sessionId); }],
  ];
}
