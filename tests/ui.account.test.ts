import { describe, expect, it } from 'vitest';
import type { AccountState } from '../src/contracts/app';
import type { ApiErrorCode, SaveBrief } from '../src/contracts/net';
import { accessOf, ago, blamed, brief, choiceFace, choiceKey, choiceText, cleanName, cleanRecovery, codeFile, codeGroups, formatRecovery, heroLine, moment, nameProblem, newPasswordProblem, passwordProblem, recoveryProblem, roomGate, safeFile, shownSync, SYNC_SIGN, syncText, versionNote, waitText } from '../src/ui/account/logic';
import { createFakeAccount, fillFake, SAVES, type FakeAction } from '../src/ui/dev/fakeAccount.mjs';

const N = '\u00a0', MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, now = new Date(2026, 11, 22, 14, 5).getTime();
const state = (o: Partial<AccountState> = {}): AccountState => ({ status: 'active', name: 'Astra', registration: true, sync: 'saved', syncedAt: now, choice: null, ...o });
const save = (o: Partial<SaveBrief> = {}): SaveBrief => ({ rev: null, savedAt: now, device: 'iPhone, Safari', characters: [{ name: 'Nyx', classId: 'shade', level: 3 }, { name: 'Torvald', classId: 'guardian', level: 12 }], playTime: 5400, regions: 1, ...o });
const plain = (s: string) => s.replaceAll(N, ' ');

describe('Eingaben', () => {
  it('nimmt erlaubte Namen, auch zerlegte Umlaute und Rand', () => { for (const n of ['Astra', 'Öl-Göttin', ' Nyx ', 'a_1', 'O\u0308lgo\u0308tze', 'Straßenlicht']) expect(nameProblem(n), n).toBeNull(); expect(cleanName(' O\u0308l ')).toBe('Öl'); });
  it('nennt bei Namen den genauen Grund', () => {
    expect(nameProblem('  ')).toMatch(/Gib deinen Namen/); expect(nameProblem('ab')).toMatch(/Mindestens/); expect(nameProblem('a'.repeat(17))).toMatch(/Höchstens/); expect(nameProblem('7Raben')).toMatch(/Buchstaben\.$/);
    expect(nameProblem('Zwei Worte')).toMatch(/Nur Buchstaben/); expect(nameProblem('Аstra')).toMatch(/Buchstaben/); // kyrillisches А
  });
  it('prüft neue Passwörter auf Länge und Namen, sonst auf nichts', () => {
    expect(newPasswordProblem('', 'Astra')).toMatch(/Wähle/); expect(newPasswordProblem('1234567')).toMatch(/Mindestens/); expect(newPasswordProblem('x'.repeat(129))).toMatch(/Höchstens/); expect(newPasswordProblem('x'.repeat(128))).toBeNull();
    expect(newPasswordProblem('strassenlicht', 'Straßenlicht')).toMatch(/Name/); expect(newPasswordProblem('nur worte hier', 'Astra')).toBeNull(); expect(newPasswordProblem('        ')).toBeNull();
  });
  it('vorhandenes Passwort: Unmögliches kostet keinen Versuch', () => { expect(passwordProblem('')).toMatch(/Gib/); expect(passwordProblem('kurz')).toMatch(/mindestens/); expect(passwordProblem('mondlicht')).toBeNull(); });
});

describe('Wiederherstellungscode', () => {
  const code = 'ABCDE-FGHJK-MNPQR-STVWX';
  it('liest ihn ohne Rücksicht auf Leerzeichen, Striche und Groß/Klein', () => { for (const t of [code, code.toLowerCase(), 'abcde fghjk\n mnpqr – stvwx ', 'ABCDEFGHJKMNPQRSTVWX']) { expect(formatRecovery(t)).toBe(code); expect(recoveryProblem(t)).toBeNull(); } expect(cleanRecovery(' a-b c')).toBe('ABC'); });
  it('gliedert beim Tippen, ohne am Ende einen Strich zu erzwingen', () => { expect(formatRecovery('abcde')).toBe('ABCDE'); expect(formatRecovery('abcdef')).toBe('ABCDE-F'); expect(formatRecovery('ABCDE-')).toBe('ABCDE'); });
  it('zeigt vier Gruppen und verschluckt nichts', () => { expect(codeGroups(code)).toEqual(['ABCDE', 'FGHJK', 'MNPQR', 'STVWX']); expect(codeGroups('A'.repeat(24)).join('')).toHaveLength(24); expect(codeGroups('A'.repeat(24))).toHaveLength(4); });
  it('sagt, wie viele Zeichen dastehen', () => { expect(recoveryProblem('')).toMatch(/Gib/); expect(plain(recoveryProblem('ABC')!)).toBe('Der Code hat 20 Zeichen, hier stehen 3.'); expect(plain(recoveryProblem('A'.repeat(21))!)).toContain('21'); });
  it('Datei enthält Namen und Code, der Dateiname nur den Namen', () => { const t = codeFile('Öse', code, now); expect(t).toContain(code); expect(t).toContain('Öse'); expect(safeFile('Öse_ß-1')).toBe('oese_ss-1'); });
});

describe('Antworten', () => {
  it('ordnet Ablehnungen dem richtigen Feld zu', () => {
    expect(blamed('register', 'name_taken')).toBe('name'); expect(blamed('register', 'password_weak')).toBe('password'); expect(blamed('login', 'wrong_credentials')).toBe('password'); expect(blamed('recover', 'wrong_credentials')).toBe('code');
    expect(blamed('password', 'wrong_credentials')).toBe('current'); expect(blamed('password', 'password_weak')).toBe('next'); expect(blamed('delete', 'wrong_credentials')).toBe('password'); for (const c of ['offline', 'busy', 'too_many_requests', 'internal', 'registration_closed'] as ApiErrorCode[]) expect(blamed('login', c)).toBeNull();
  });
  it('zählt Sekunden, ab 100 auch Minuten', () => { expect(plain(waitText(29_100))).toBe('30 s'); expect(plain(waitText(1))).toBe('1 s'); expect(waitText(899_000)).toBe('14:59'); expect(plain(waitText(-5))).toBe('0 s'); });
});

describe('Zeit in Worten', () => {
  it('relativ', () => { const t = (d: number) => plain(ago(now - d, now)); expect(t(-5000)).toBe('gerade eben'); expect(t(59_000)).toBe('gerade eben'); expect(t(MIN)).toBe('vor 1 Minute'); expect(t(2 * MIN)).toBe('vor 2 Minuten'); expect(t(HOUR)).toBe('vor 1 Stunde'); expect(t(13 * HOUR)).toBe('vor 13 Stunden'); expect(t(15 * HOUR)).toBe('gestern'); expect(t(4 * DAY)).toBe('vor 4 Tagen'); expect(t(40 * DAY)).toMatch(/^am \d+\.\d+\.2026$/); });
  it('kurz nach Mitternacht zählen Stunden, nicht „gestern“', () => { const n = new Date(2026, 11, 22, 1, 0).getTime(); expect(plain(ago(n - 3 * HOUR, n))).toBe('vor 3 Stunden'); });
  it('Zeitpunkt', () => { expect(moment(now, now)).toBe('heute, 14:05'); expect(moment(now - DAY, now)).toBe('gestern, 14:05'); expect(moment(new Date(2026, 11, 3, 9, 7).getTime(), now)).toBe('3.12.2026, 9:07'); });
});

describe('Zustand in Texten', () => {
  it('Abgleich nach docs/SERVER.md 5.4', () => {
    const t = (sync: AccountState['sync'], syncedAt = now - 2 * MIN) => plain(syncText({ sync, syncedAt }, now)); expect(t('saved')).toBe('Gesichert, vor 2 Minuten'); expect(t('saved', 0)).toBe('Gesichert'); expect(t('pending')).toBe('Wird gesichert …'); expect(t('sending')).toBe('Wird gesichert …');
    expect(t('offline')).toBe('Nur auf diesem Gerät. Der Server antwortet nicht.'); expect(t('conflict')).toBe('Zwei Stände. Wähle einen aus.'); expect(t('blocked')).toBe('Der Server nimmt diesen Stand nicht an.'); expect(SYNC_SIGN.conflict.tone).toBe('call');
  });
  it('Zugang: nichts in der ersten Sekunde, nichts ohne Server', () => {
    expect(accessOf(state({ status: 'checking' }), 999).kind).toBe('none'); expect(accessOf(state({ status: 'checking' }), 1000)).toEqual({ kind: 'checking', text: 'Konto wird geprüft …' }); expect(accessOf(state({ status: 'unavailable' }), 5000).kind).toBe('none'); expect(accessOf(state({ status: 'guest' }), 0).kind).toBe('signin');
    expect(accessOf(state({ status: 'expired' }), 0)).toMatchObject({ kind: 'expired', text: 'Deine Anmeldung ist abgelaufen. Dein Spielstand liegt auf diesem Gerät.' }); expect(accessOf(state(), 0)).toEqual({ kind: 'account', name: 'Astra', sync: 'saved', note: null });
  });
  it('offene Entscheidung überstimmt den Abgleich', () => { const choice = { kind: 'adopt' as const, local: save(), server: null }; expect(shownSync(state({ choice }))).toBe('conflict'); expect(accessOf(state({ choice }), 0)).toMatchObject({ note: 'Ein Stand wartet auf dich.' }); expect(accessOf(state({ choice: { ...choice, kind: 'conflict' } }), 0)).toMatchObject({ note: 'Zwei Stände. Wähle einen aus.' }); });
  it('Räume: Server, Konto, Entscheidung', () => { const choice = { kind: 'conflict' as const, local: save(), server: save({ rev: 4 }) }; expect((['unavailable', 'checking', 'guest', 'expired', 'active'] as const).map((status) => roomGate(state({ status })))).toEqual(['closed', 'wait', 'signin', 'signin', 'open']); expect(roomGate(state({ choice }))).toBe('choice'); });
});

describe('Stände', () => {
  it('Kurzfassung', () => { const b = brief(save(), now); expect(b.heroes.map((x) => x.name)).toEqual(['Torvald', 'Nyx']); expect(plain(b.regions)).toBe('1 Gebiet'); expect(plain(b.play)).toBe('1 Std. 30 Min.'); expect(b.when).toBe('heute, 14:05'); expect(brief(save({ device: null, regions: 4 }), now)).toMatchObject({ device: 'Unbekanntes Gerät', regions: `4${N}Gebiete` }); });
  it('Zeile je Fassung', () => { expect(plain(heroLine(save()))).toBe('Torvald (Level 12), Nyx (Level 3)'); expect(plain(heroLine(save(), 1))).toBe('Torvald (Level 12) und 1 weiterer'); expect(plain(heroLine(SAVES.full(now), 2))).toMatch(/und 4 weitere$/); expect(heroLine(save({ characters: [] }))).toBe('Ohne Wanderer'); expect(versionNote({ ...save(), rev: 3, source: 'run', current: false, device: null }, now)).toBe('heute, 14:05\u00a0· nach einer Expedition'); });
  it('Texte der drei Arten; ein Konflikt kennt kein Später', () => { expect(choiceText('adopt')).toMatchObject({ title: 'Hier liegt schon ein Stand', later: 'Später', local: { pick: 'Übernehmen' }, server: { pick: 'Kontostand behalten' } }); expect(choiceText('transfer').title).toBe('Stand von der alten Seite'); const c = choiceText('conflict'); expect(c.later).toBeNull(); expect(c.local.pick).toBe(c.server.pick); expect(plain(c.text)).toContain('30 Tage'); });
  it('erkennt dieselbe Entscheidung wieder, eine neue nicht', () => { const c = { kind: 'conflict' as const, local: save(), server: save({ rev: 4 }) }; expect(choiceKey(c)).toBe(choiceKey(structuredClone(c))); expect(choiceKey({ ...c, server: save({ rev: 5 }) })).not.toBe(choiceKey(c)); });
  it('örtliches Sichern macht aus einem Konflikt keine neue Entscheidung, zeichnet die Karten aber neu', () => {
    const c = { kind: 'conflict' as const, local: save(), server: save({ rev: 4 }) }, later = { ...c, local: save({ savedAt: now + 5000, playTime: 9000 }) }; expect(choiceKey(later)).toBe(choiceKey(c)); expect(choiceFace(later)).not.toBe(choiceFace(c)); expect(choiceFace(structuredClone(c))).toBe(choiceFace(c));
    const t = { ...c, kind: 'transfer' as const }; expect(choiceKey({ ...t, local: save({ savedAt: now + 5000 }) })).not.toBe(choiceKey(t)); expect(choiceKey({ ...c, kind: 'adopt' })).not.toBe(choiceKey(c));
  });
});

describe('Nachgestelltes Konto', () => {
  const PW = 'nebel-ueber-dem-moor', make = () => { const a = createFakeAccount({ now: () => now }); fillFake(a); return a; };
  type Call = Exclude<FakeAction, 'forgetDevice' | 'playAsGuest' | 'ladder'>; const calls: Record<Call, (a: ReturnType<typeof make>) => Promise<{ ok: boolean }>> = {
    register: (a) => a.register('Morgana', PW), login: (a) => a.login('astra', 'mondlicht'), recover: (a) => a.recover('Astra', a.ctl.accounts.get('astra')!.code.toLowerCase(), PW), logout: (a) => a.logout(), logoutAll: (a) => a.logoutAll(), changePassword: (a) => a.changePassword('mondlicht', PW), newRecoveryCode: (a) => a.newRecoveryCode('mondlicht'),
    deleteAccount: (a) => a.deleteAccount('mondlicht'), devices: (a) => a.devices(), choose: (a) => { a.offerLocal(); return a.choose('later'); }, syncNow: (a) => a.syncNow(), versions: (a) => a.versions(), restoreVersion: (a) => a.restoreVersion(33),
  };
  for (const [name, call] of Object.entries(calls) as [Call, (typeof calls)[Call]][]) it(`${name}: offline, zu viele Versuche, Erfolg`, async () => {
    const a = make(), open = !['register', 'login', 'recover'].includes(name); if (open) a.ctl.enter('Astra');
    a.ctl.fail[name] = 'offline'; expect(await call(a)).toMatchObject({ ok: false, code: 'offline' }); a.ctl.fail[name] = { code: 'too_many_requests', retryAfter: 30, times: 1 }; expect(await call(a)).toMatchObject({ ok: false, retryAfter: 30 }); expect(await call(a)).toMatchObject({ ok: true });
  });
  it('Anmelden bietet den Gaststand einmal an und sperrt so lange Räume', async () => { const a = make(); await a.register('Morgana', PW); expect(a.state.choice).toMatchObject({ kind: 'adopt', server: null }); expect(roomGate(a.state)).toBe('choice'); await a.choose('local'); expect(roomGate(a.state)).toBe('open'); await a.logout(); await a.login('Morgana', PW); expect(a.state.choice).toBeNull(); expect(a.offerLocal()).toBe(true); });
  it('meldet mit Offenem erst auf Nachdruck ab', async () => { const a = make(); a.ctl.enter('Astra'); a.ctl.dirty = true; expect(await a.logout()).toMatchObject({ code: 'offline' }); expect(a.state.status).toBe('active'); await a.logout(true); expect(a.state.status).toBe('guest'); });
  it('protokolliert Vorgänge, nie Eingaben', async () => { const a = make(); await a.login('Astra', 'geheimnis'); expect(JSON.stringify(a.ctl.log)).toBe('["login"]'); });
});
