import type { ApiRoutes } from '../../src/contracts/net';
import { checkName, checkPassword, cleanName, nameKey, normalPassword } from '../auth/names';
import { Gate, checkHash, cleanCode, dummyHash, hashPassword, newRecoveryCode, newToken, outdated, recoveryHash, sha256 } from '../auth/password';
import { Backoff, type Clock, Known, Window } from '../auth/throttle';
import { FAULT } from '../fault';
import { Answer, type Ctx, type Route } from '../http';
import type { Helper } from '../worker/jobs';

export interface AccountDeps { helper: Helper; /** neue Konten erlaubt */ registration(): boolean; /** so viele neue Konten in 24 Stunden, über alle Anschlüsse */ perDay?: number; /** Sitzungen sind beendet: Raumverbindungen trennen */ ended(ids: number[]): void; /** Konto ist gelöscht */ removed?(accountId: number): void; now?: Clock; prover?: Prover }
type In<K extends keyof ApiRoutes> = ApiRoutes[K]['in']; type Out<K extends keyof ApiRoutes> = ApiRoutes[K]['out'];
const HOUR = 36e5;

/** Prüft Passwörter mit Drosselung. Es gibt genau einen für den ganzen Dienst: Anmelden, Kontoverwaltung und Veröffentlichen zählen dieselben Versuche. */
export class Prover {
  readonly gate = new Gate(); readonly byName: Backoff; private perName: Window; readonly known = new Known(); readonly byAddress: Window; private dummy = dummyHash();
  constructor(private helper: Helper, now: Clock = Date.now) { this.byName = new Backoff(5, 30_000, 15 * 60_000, now); this.perName = new Window(60, HOUR, now); this.byAddress = new Window(20, 15 * 60_000, now); }
  /**
   * Prüft ein Passwort. Gezählt wird vor der langen Berechnung, sonst liefen viele gleichzeitige Versuche an der Drosselung vorbei. Unbekannte Namen
   * durchlaufen dieselbe Berechnung und dieselbe Zählung: Antwort und Dauer verraten nicht, ob es den Namen gibt.
   * Die Wartezeit gilt je Name und Anschluss: Namen sind in Räumen sichtbar, sonst sperrte jeder Fremde den Besitzer aus. Gegen Raten von vielen
   * Anschlüssen zugleich zählt der Name auch insgesamt; Anschlüsse, die sich hier schon angemeldet haben, sind davon ausgenommen. Wen das trifft, der
   * bleibt auf seinen Geräten angemeldet und kommt auf einem neuen mit dem Wiederherstellungscode hinein.
   */
  async prove(c: Ctx, key: string, password: unknown, find: () => ReturnType<Helper['credentials']>) {
    const { byName, byAddress, perName, known } = this, k = sha256(key), here = `${k}|${c.sender}`; patience(byName.wait(here), byAddress.wait(c.sender)); const crowd = known.has(here) ? 0 : perName.wait(k); if (crowd) throw FAULT.nameWait(crowd); byName.hit(here); byAddress.hit(c.sender); perName.hit(k); const pw = normalPassword(password);
    const a = await find(); let good: boolean; try { good = await this.gate.run(c.sender, () => checkHash(pw, a?.pwHash ?? this.dummy)); } catch (e) { byName.undo(here); byAddress.undo(c.sender); perName.undo(k); throw e; }
    if (!a || !good) throw FAULT.credentials(); byName.clear(here); byAddress.undo(c.sender); perName.undo(k); known.add(here); return { ...a, pw };
  }
  /** Das Passwort des angemeldeten Kontos noch einmal */
  async own(c: Ctx, password: unknown) { const l = await c.login(), a = await this.prove(c, `KONTO ${l.accountId}`, password, /* Großbuchstaben kommen in keinem `nameKey` vor: Niemand trifft diesen Zähler über den Anmeldenamen */ () => this.helper.credentials({ id: l.accountId })); return { l, a }; }
}
const patience = (...waits: number[]) => { const w = Math.max(...waits); if (w > 0) throw FAULT.tooMany(w); };

export function accountRoutes(d: AccountDeps): [string, Route][] {
  const { helper } = d, now = d.now ?? Date.now, prover = d.prover ?? new Prover(helper, now), { gate, byName, known, byAddress } = prover, prove = prover.prove.bind(prover), own = prover.own.bind(prover);
  const recoverAddress = new Window(10, HOUR, now), registerAddress = new Window(5, HOUR, now);

  return [
    ['GET account', async (c): Promise<Out<'GET account'>> => helper.info((await c.login()).accountId)],
    ['POST register', async (c) => {
      const b = await c.json<In<'POST register'>>(); if (!d.registration()) throw FAULT.closed(); const name = checkName(cleanName(b.name)), pw = checkPassword(b.password, name); patience(registerAddress.wait(c.sender));
      if (await helper.taken(name)) { patience(byAddress.wait(c.sender)); byAddress.hit(c.sender); throw FAULT.taken(); } if ((await helper.newAccounts()) >= (d.perDay ?? Infinity)) throw FAULT.full(); registerAddress.hit(c.sender);
      try {
        const hash = await gate.run(c.sender, () => hashPassword(pw)), code = newRecoveryCode(), token = newToken(), id = await helper.create(name, hash, recoveryHash(code)), { ended: _e, ...account } = await helper.login(id, hash, sha256(token), c.device); known.add(`${sha256(nameKey(name))}|${c.sender}`); c.setToken(token); c.note({ neu: id });
        return new Answer({ status: 201, body: { account, recoveryCode: code } satisfies Out<'POST register'> });
      } catch (e) { registerAddress.undo(c.sender); throw e; }
    }],
    ['POST login', async (c): Promise<Out<'POST login'>> => {
      const b = await c.json<In<'POST login'>>(), name = cleanName(b.name), a = await prove(c, nameKey(name), b.password, () => helper.credentials({ name })), token = newToken();
      const better = outdated(a.pwHash) ? await gate.run(c.sender, () => hashPassword(a.pw)) : undefined, { ended, ...account } = await helper.login(a.id, a.pwHash, sha256(token), c.device, better); d.ended(ended); c.setToken(token); c.note({ an: a.id }); return { account };
    }],
    ['POST recover', async (c): Promise<Out<'POST recover'>> => {
      const b = await c.json<In<'POST recover'>>(), name = cleanName(b.name), k = sha256(nameKey(name)); patience(recoverAddress.wait(c.sender)); const pw = checkPassword(b.password, name); recoverAddress.hit(c.sender);
      const a = await helper.credentials({ name }), given = recoveryHash(cleanCode(b.code)); // 100 Bit Zufall: ein schneller Hash genügt, verglichen werden nur Hashes
      // Keine Grenze je Name: Sie hielte nur den Besitzer auf, raten lässt sich der Code nicht. Falsche Codes kosten keine lange Berechnung, bei unbekannten Namen ebenso.
      if (!a || a.recoveryHash !== given) throw FAULT.recovery(); const hash = await gate.run(c.sender, () => hashPassword(pw));
      const code = newRecoveryCode(), token = newToken(), { ended, ...account } = await helper.recover(a.id, given, hash, recoveryHash(code), sha256(token), c.device); d.ended(ended); byName.clear(`${k}|${c.sender}`); known.add(`${k}|${c.sender}`); c.setToken(token); c.note({ an: a.id }); return { account, recoveryCode: code };
    }],
    ['POST logout', async (c) => { const l = await c.login().catch(() => null); if (l) d.ended((await helper.logout(l.sessionId)).ended); c.setToken(null); return undefined; }],
    ['POST logout-all', async (c): Promise<Out<'POST logout-all'>> => { const l = await c.login(), { ended } = await helper.logoutOthers(l.accountId, l.sessionId); d.ended(ended); return { ended: ended.length }; }],
    ['POST password', async (c) => {
      const b = await c.json<In<'POST password'>>(), { l, a } = await own(c, b.current), pw = checkPassword(b.next, l.name), hash = await gate.run(c.sender, () => hashPassword(pw)); d.ended((await helper.setPassword(l.accountId, a.pwHash, hash, l.sessionId)).ended); return undefined;
    }],
    ['POST recovery-code', async (c): Promise<Out<'POST recovery-code'>> => { const b = await c.json<In<'POST recovery-code'>>(), { l, a } = await own(c, b.password), code = newRecoveryCode(); await helper.setRecovery(l.accountId, a.pwHash, recoveryHash(code)); return { recoveryCode: code }; }],
    ['POST delete-account', async (c) => { const b = await c.json<In<'POST delete-account'>>(), { l, a } = await own(c, b.password); d.ended((await helper.remove(l.accountId, a.pwHash)).ended); d.removed?.(l.accountId); c.setToken(null); return undefined; }],
    ['GET devices', async (c): Promise<Out<'GET devices'>> => { const l = await c.login(); return helper.devices(l.accountId, l.sessionId); }],
  ];
}
