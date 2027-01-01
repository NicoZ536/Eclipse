import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type ChildProcess, execFile, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { WebSocket } from 'ws';
import { ROOM_PROTOCOL } from '../src/contracts/net';
import { startAdmin } from '../server/admin';
import { verify } from '../server/worker/backup';
import { ORIGIN, PASSWORD, browser, envelope, profile, site } from './server.kit';

// Der gebaute Dienst als eigener Prozess: Helferfaden, Signale, Absturz, belegter Port.
const top = mkdtempSync(join(tmpdir(), 'eclipse-dienst-')), dist = join(top, 'server'), web = join(top, 'web'), running = new Set<ChildProcess>(); let port = 0;
beforeAll(async () => { await build({ configFile: 'vite.server.config.ts', logLevel: 'error', build: { outDir: dist } }); site(web); port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); }); }); }, 60_000);
afterAll(() => { for (const p of running) p.kill('SIGKILL'); rmSync(top, { recursive: true, force: true }); });
const env = (home: string) => ({ PATH: process.env.PATH!, ECLIPSE_HOME: home, ECLIPSE_PORT: String(port), ECLIPSE_BASE: '/Eclipse/', ECLIPSE_ORIGIN: ORIGIN, ECLIPSE_WEB: web, NODE_NO_WARNINGS: '1' });
async function run(home: string) { const p = spawn(process.execPath, [join(dist, 'main.mjs')], { env: env(home) }); running.add(p); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); const end = new Promise<number | null>((ok) => p.on('exit', (c) => { running.delete(p); ok(c); })); while (!out.includes('läuft auf') && p.exitCode === null) await new Promise((r) => setTimeout(r, 20)); return { p, end, out: () => out }; }
const tool = (home: string, ...a: string[]) => new Promise<{ code: number; out: string }>((ok) => execFile(process.execPath, [join(dist, 'steuerung.mjs'), ...a], { env: env(home) }, (e, o, x) => ok({ code: e ? Number(e.code) : 0, out: o + x })));
const url = () => `http://127.0.0.1:${port}/Eclipse/`;

describe('Dienst als Prozess', () => {
  // Beides kostet sonst in jedem Faden zweistellige MiB: docs/befunde/server-s1.md
  it('besteht aus kleinen Stücken in reinem ASCII', () => { for (const f of readdirSync(dist)) { const b = readFileSync(join(dist, f)); expect(b.length, f).toBeLessThan(1_000_000); expect(b.every((x) => x < 128), f).toBe(true); } });
  it('lädt den Kartenbau nur, wo Karten entstehen', () => {
    /** alles, was ein Faden beim Start lädt */ const load = (f: string, all = new Map<string, string>()) => { if (all.has(f)) return all; const t = readFileSync(join(dist, f), 'utf8'); all.set(f, t); for (const m of t.matchAll(/^(?:import|export)\b[^;]*?["']\.\/([^"']+\.mjs)["']/gm)) load(m[1]!, all); return all; }, builds = (f: string) => [...load(f).values()].some((t) => /\brawLevel\b/.test(t));
    expect(['worker.mjs', 'pruefer.mjs'].map(builds)).toEqual([true, true]); expect(['main.mjs', 'halle.mjs', 'meister.mjs'].map(builds)).toEqual([false, false, false]); expect(load('halle.mjs').size).toBeGreaterThan(10);
  });
  it('verliert bei SIGKILL mitten im Schreiben keinen bestätigten Stand', async () => {
    const home = join(top, 'a'); let known = 0, gold = 0; const b = browser(url());
    for (let round = 0; round < 4; round++) {
      const s = await run(home); if (!round) expect((await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD })).status).toBe(201); const at = (await b.json('GET', 'api/account')).body.saveRev as number; expect(at).toBeGreaterThanOrEqual(known); if (at) expect((await b.json('GET', 'api/save')).body.data).toContain('"gold":'); known = at;
      const kill = setTimeout(() => s.p.kill('SIGKILL'), 60 + round * 45); for (let i = 0; i < 18; i++) { try { const r = await b.put(known, envelope(profile('Mira', 'guardian', ++gold))); if (r.status !== 200) break; known = r.body.rev; } catch { break; } } clearTimeout(kill); s.p.kill('SIGKILL'); await s.end; expect(verify(join(home, 'daten', 'spiel.db'))).toBe(1);
    }
    expect(known).toBeGreaterThan(3); const s = await run(home); s.p.kill('SIGTERM'); expect(await s.end).toBe(0); expect(readdirSync(join(home, 'daten'))).toEqual(['spiel.db']); expect(existsSync(join(home, 'lauf', 'steuerung.sock'))).toBe(false); expect(statSync(join(home, 'daten', 'spiel.db')).mode & 0o077).toBe(0);
  });
  it('bricht bei belegtem Port ab, ohne etwas anzulegen, und startet im selben Ordner nie doppelt', async () => {
    const s = await run(join(top, 'b')), other = join(top, 'c'), x = await run(other); expect(await x.end).toBe(78); expect(x.out()).toContain('ist belegt'); expect(existsSync(join(other, 'daten'))).toBe(false); const keep = port; port = 0; const y = await run(join(top, 'b')); expect(await y.end).toBe(78); expect(y.out()).toContain('läuft der Dienst schon'); port = keep; expect((await fetch(`${url()}api/status`)).status).toBe(200); s.p.kill('SIGTERM'); expect(await s.end).toBe(0);
  });
  it('behält Gruppen über einen Absturz', async () => {
    const home = join(top, 'g'); let s = await run(home); const info = async () => (await (await fetch(`${url()}api/status`)).json()) as { build: string };
    const member = async (name: string) => { const b = browser(url()), p = profile(name, 'guardian'); await b.json('POST', 'api/register', { name, password: PASSWORD }); await b.put(0, envelope(p)); return { b, id: p.characters[0]!.id }; };
    const dial = async (m: Awaited<ReturnType<typeof member>>) => { const w = new WebSocket(`${url().replace('http', 'ws')}api/raum`, { headers: { origin: ORIGIN, cookie: m.b.cookie } }), got: any[] = []; w.on('error', () => {}); w.on('message', (d, bin) => { if (!bin) got.push(JSON.parse(String(d))); }); await new Promise((r) => w.on('open', r)); const send = (x: object) => w.send(JSON.stringify(x)), wait = async (f: (x: any) => unknown) => { for (let i = 0; i < 300 && !got.some(f); i++) await new Promise((r) => setTimeout(r, 20)); return got.filter(f).at(-1); }; send({ t: 'hello', v: ROOM_PROTOCOL, build: (await info()).build }); await wait((x) => x.t === 'party'); send({ t: 'presence', where: 'menu', characterId: m.id, companion: 'c_healer' }); return { send, wait, got }; };
    const [m, n] = [await member('Mira'), await member('Nyx')], a = await dial(m), b = await dial(n); a.send({ t: 'invite.link' }); const { url: link } = await a.wait((x) => x.t === 'invite.link'); b.send({ t: 'invite.use', code: link.slice(-6) }); const { party } = await b.wait((x) => x.t === 'party' && x.party); expect(party.members).toHaveLength(2); await new Promise((r) => setTimeout(r, 4000)); s.p.kill('SIGKILL'); await s.end;
    s = await run(home); const again = (await dial(n)).got.find((x) => x.t === 'party').party; expect(again).toMatchObject({ id: party.id, lead: party.lead }); expect(again.members.map((x: any) => x.name)).toEqual(['Mira', 'Nyx']); expect((await tool(home, 'stumm', 'Mira', '2')).out).toContain('Darf bis'); expect((await tool(home, 'stumm', 'Mira', '0')).out).toContain('wieder schreiben'); expect((await tool(home, 'meldungen')).out).toContain('Keine Meldungen'); s.p.kill('SIGTERM'); expect(await s.end).toBe(0);
  }, 40_000);
  it('beginnt nicht leer, wenn die Datenbank fehlt, aber Sicherungen da sind', async () => {
    const home = join(top, 'e'); mkdirSync(join(home, 'sicherungen', 'taeglich'), { recursive: true }); writeFileSync(join(home, 'sicherungen', 'taeglich', 'spiel-2026-01-01.db.gz'), 'x'); const s = await run(home); expect(await s.end).toBe(78); expect(s.out()).toContain('eclipse wiederherstellen'); expect(existsSync(join(home, 'daten'))).toBe(false);
  });
  it('gibt die Sperre frei, wenn das Warten endet, abgebrochen wird oder das Skript dahinter verschwindet', async () => {
    const home = join(top, 'f'), calls: boolean[] = [], admin = await startAdmin(join(home, 'lauf', 'steuerung.sock'), { drain: (v: boolean) => { calls.push(v); }, rooms: { status: () => ({ runs: 1 }) } } as never), until = async (v: boolean) => { for (let i = 0; i < 300 && calls.at(-1) !== v; i++) await new Promise((r) => setTimeout(r, 50)); expect(calls.at(-1)).toBe(v); };
    expect((await tool(home, 'ruhe', '1', 'halten')).code).toBe(3); expect(calls.at(-1)).toBe(false); const args = [join(dist, 'steuerung.mjs'), 'ruhe', '60', 'halten'];
    for (const s of ['SIGHUP', 'SIGTERM'] as const) { const p = spawn(process.execPath, args, { env: env(home), stdio: 'ignore' }); running.add(p); await until(true); p.kill(s); await until(false); running.delete(p); }
    const p = spawn('bash', ['-c', '"$@"; true', 'x', process.execPath, ...args], { env: env(home), stdio: 'ignore' }); running.add(p); await until(true); p.kill('SIGKILL'); await until(false); running.delete(p); admin.close();
  }, 60_000);
  it('lässt sich steuern: Stand, Sicherung, Code, Leerlaufen, Probe', async () => {
    const home = join(top, 'd'), s = await run(home), b = browser(url()); await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD }); expect((await tool(home, 'status')).out).toMatch(/Konten +1/); const file = (await tool(home, 'sichern', 'vor-update')).out.trim(); expect(existsSync(file)).toBe(true); const code = (await tool(home, 'code', 'mira')).out.trim(); expect((await b.json('POST', 'api/recover', { name: 'Mira', code, password: 'ein-neues-wort' })).status).toBe(200); expect((await tool(home, 'code', 'Niemand')).out).toContain('Kein Konto');
    await tool(home, 'leerlaufen', 'an'); expect((await b.json('GET', 'api/status')).body.draining).toBe(true); await tool(home, 'leerlaufen', 'aus'); expect((await tool(home, 'ruhe', '1')).code).toBe(0); const pr = await tool(home, 'probe', web, file); expect(pr).toMatchObject({ code: 0 }); expect(pr.out).toContain('1 Konten'); expect(existsSync(join(home, 'lauf', 'probe'))).toBe(false); expect((await tool(home, 'status')).out).toMatch(/Konten +1/);
    s.p.kill('SIGTERM'); await s.end; expect((await tool(home, 'status')).code).toBe(1); expect((await tool(home, 'sichern')).code).toBe(0); expect(readFileSync(join(home, 'logs', 'dienst.log'), 'utf8')).toContain('ende');
  });
});
