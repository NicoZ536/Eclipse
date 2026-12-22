/** Grenzen, die den Rechner und die Sicherungen schützen: Platz, Zahl der Konten, gleichzeitige Stände, Sperre auf Zeit. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { askAdmin, startAdmin } from '../server/admin';
import { Slots } from '../server/auth/password';
import { backupDb, hasBackups } from '../server/worker/backup';
import { Db } from '../server/worker/db';
import { ORIGIN, PASSWORD, browser, cleanup, envelope, folder, profile, serve } from './server.kit';
afterEach(cleanup);
const register = (s: { url: string }, name: string) => browser(s.url).json('POST', 'api/register', { name, password: PASSWORD });
const DAY = 864e5, name = (t: Date) => `spiel-${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}.db.gz`;

describe('Sicherungen bei knappem Platz und verdächtigem Inhalt', () => {
  const now = new Date(2026, 5, 30, 4, 17), at = (n: number) => new Date(2026, 5, 30 - n, 4, 17);
  function setup(accounts: number, old = 20) {
    const home = folder(), dir = join(home, 'sicherungen'), daily = join(dir, 'taeglich'); mkdirSync(daily, { recursive: true }); for (let i = 1; i <= old; i++) writeFileSync(join(daily, name(at(i))), 'alt');
    const make = (n: number) => { const db = new Db(join(home, `${randomBytes(4).toString('hex')}.db`)); for (let i = 0; i < n; i++) db.run('INSERT INTO accounts (public_id,name,name_key,pw_hash,recovery_hash,created_at,pw_changed_at,last_seen_at) VALUES (?,?,?,?,?,1,1,1)', `p${i}`, `n${i}`, `n${i}`, 'x', 'x'); return db; };
    return { dir, make, db: make(accounts), files: () => readdirSync(daily).filter((f) => f.endsWith('.gz')).sort() };
  }
  it('behält auch dann die letzten Tage und eine Wochensicherung', async () => {
    const { dir, db, files } = setup(3); await backupDb(db, dir, 'taeglich', 14, now, Infinity, () => 300e6); expect(files().slice(-3)).toEqual([name(at(2)), name(at(1)), name(now)]); expect(files()).toHaveLength(4); db.close();
  });
  it('dünnt ebenso aus, wenn Datenbank und Sicherungen ihre Grenze überschreiten', async () => { const { dir, db, files } = setup(3); await backupDb(db, dir, 'taeglich', 14, now, 1000, () => 9e9); expect(files()).toHaveLength(4); db.close(); });
  it('sichert nicht, wenn es den Rechner füllen würde, und sagt es; das Vorhandene bleibt', async () => {
    const { dir, db, files } = setup(3); await expect(backupDb(db, dir, 'taeglich', 14, now, Infinity, () => 150e6)).rejects.toThrow(/Zu wenig Platz.*150 MB frei/); expect(files()).toHaveLength(4); expect(files().at(-1)).toBe(name(at(1))); expect(readdirSync(join(dir, 'taeglich')).some((f) => f.startsWith('.laeuft'))).toBe(false); db.close();
  });
  it('verdrängt nichts Älteres, solange plötzlich viele Konten fehlen', async () => {
    const { dir, make, db, files } = setup(10, 13); await backupDb(db, dir, 'taeglich', 14, now); expect(files()).toHaveLength(14); db.close(); const empty = make(1);
    await backupDb(empty, dir, 'taeglich', 14, new Date(now.getTime() + 36e5)); expect(files()).toHaveLength(15); expect(files().at(-1)).toMatch(/2026-06-30_\d{6}/); // die gute von heute bleibt
    for (let d = 1; d <= 10; d++) await backupDb(empty, dir, 'taeglich', 14, new Date(now.getTime() + d * DAY), Infinity, () => 300e6); expect(files()).toHaveLength(25); expect(files()[0]).toBe(name(at(13)));
    await backupDb(empty, dir, 'taeglich', 14, new Date(now.getTime() + 15 * DAY)); expect(files().length).toBeLessThan(25); expect(JSON.parse(readFileSync(join(dir, '.stand.json'), 'utf8')).accounts).toBe(1); empty.close(); // nach der Frist gilt der neue Stand
  });
  it('erkennt vorhandene Sicherungen', () => { const { dir, db } = setup(1, 1); expect(hasBackups(dir)).toBe(true); expect(hasBackups(join(dir, 'gibtsnicht'))).toBe(false); db.close(); });
});

describe('Neue Konten und belegter Platz', () => {
  it('nimmt in 24 Stunden nur so viele neue Konten auf wie erlaubt, von welchen Anschlüssen auch immer', async () => {
    const s = await serve({ newAccounts: 2 }); for (const n of ['Mira', 'Jon']) expect((await register(s, n)).status).toBe(201); const r = await register(s, 'Nyx'); expect([r.status, r.body.error]).toEqual([403, 'registration_closed']); expect(r.body.message).toContain('morgen'); expect((await browser(s.url).json('POST', 'api/login', { name: 'Mira', password: PASSWORD })).status).toBe(200); s.clock.ahead = DAY + 1000; expect((await register(s, 'Nyx')).status).toBe(201);
  }, 30_000);
  it('schließt über der Speichergrenze die Aufnahme und hebt je Konto weniger auf; gespeichert wird weiter', async () => {
    const s = await serve(), b = browser(s.url); await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD }); expect((await b.put(0, envelope(profile()))).status).toBe(200); const home = s.home; await s.stop(); const t = await serve({ home, web: join(home, 'web'), storageMb: 0.001 }); expect((await b.fetch(`${t.url}api/status`).then((r) => r.json())).registration).toBe(false); expect((await register(t, 'Jon')).body.error).toBe('registration_closed'); expect(await t.stats()).toMatchObject({ knapp: true, accounts: 1 });
    // Unpackbarer Ballast: je Fassung rund 300 KB
    const c = browser(t.url); expect((await c.json('POST', 'api/login', { name: 'Mira', password: PASSWORD })).status).toBe(200); let rev = 1; for (let i = 0; i < 8; i++) { const p = profile('Mira', 'guardian', i); (p as any).ballast = randomBytes(220_000).toString('base64'); const r = await c.put(rev, envelope(p), { 'x-save-reason': 'resolve' }); expect(r.status).toBe(200); rev = r.body.rev; } const db = new Db(t.at.db); expect(db.get<{ n: number }>('SELECT sum(length(envelope)) n FROM saves')!.n).toBeLessThan(1_400_000); db.close(); expect((await c.json('GET', 'api/saves')).body.length).toBeGreaterThan(1);
  }, 30_000);
});

describe('Gleichzeitige Spielstände', () => {
  it('hält je Konto höchstens zwei zugleich und bittet danach um Geduld', async () => {
    const s = await serve(), b = browser(s.url); await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD }); const slow = () => { const c = connect(s.port, '127.0.0.1'); c.on('error', () => {}); c.write(`PUT /Eclipse/api/save HTTP/1.1\r\nHost: x\r\nOrigin: ${ORIGIN}\r\nCookie: ${b.cookie}\r\nIf-Match: "0"\r\nContent-Length: 5000\r\n\r\nx`); return c; }, l = [slow(), slow()]; await new Promise((r) => setTimeout(r, 300));
    const r = await b.put(0, envelope(profile())); expect([r.status, r.body.error, Number(r.headers.get('retry-after'))]).toEqual([503, 'busy', 5]); for (const c of l) c.destroy(); await vi.waitFor(async () => expect((await b.put(0, envelope(profile()))).status).toBe(200), { timeout: 5000, interval: 100 });
    for (let i = 0; i < 6; i++) expect((await b.json('GET', 'api/save')).status).toBe(200); expect((await b.json('GET', 'api/save?rev=77')).status).toBe(404); expect((await b.json('GET', 'api/save?rev=77')).status).toBe(404); expect((await b.json('GET', 'api/save')).status).toBe(200); // jede Antwort gibt ihren Platz zurück
  }, 30_000);
  it('zählt insgesamt und je Absender, eine Rückgabe wirkt einmal', () => { const s = new Slots(3, 2), a = s.take('a'); s.take('a'); expect(() => s.take('a')).toThrow(/ausgelastet/); s.take('b'); expect(() => s.take('c')).toThrow(); a(); a(); s.take('c'); expect(() => s.take('b')).toThrow(); });
  it('drosselt das Laden je Konto', async () => { const s = await serve(), b = browser(s.url); await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD }); await b.put(0, envelope(profile())); let last = 200; for (let i = 0; i < 61; i++) last = (await b.json('GET', 'api/save')).status; expect(last).toBe(429); }, 30_000);
});

describe('Sperre neuer Expeditionen', () => {
  it('endet von selbst, wenn niemand sie erneuert', async () => {
    const path = join(folder(), 'lauf', 's.sock'), calls: boolean[] = [], admin = await startAdmin(path, { drain: (v: boolean) => { calls.push(v); }, rooms: { status: () => ({ runs: 1 }) } } as never, 250), on = () => askAdmin(path, { cmd: 'leerlaufen', an: true });
    for (let i = 0; i < 4; i++) { await on(); await new Promise((r) => setTimeout(r, 100)); } expect(calls).toEqual([true, true, true, true]); await vi.waitFor(() => expect(calls.at(-1)).toBe(false), { timeout: 3000 }); await on(); await askAdmin(path, { cmd: 'leerlaufen', an: false }); await new Promise((r) => setTimeout(r, 400)); expect(calls.slice(-2)).toEqual([true, false]); admin.close(); expect(existsSync(path)).toBe(false);
  });
});
