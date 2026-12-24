import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { ROOM_PROTOCOL, type RoomServerMsg } from '../src/contracts/net';
import type { SocialServerMsg } from '../src/contracts/social';
import { startAdmin, askAdmin } from '../server/admin';
import { openRooms } from '../server/rooms';
import type { Rooms } from '../server/rooms/Rooms';
import type { Missions } from '../server/social/ports';
import { ORIGIN, PASSWORD, browser, cleanup, envelope, profile, serve } from './server.kit';
import { FakeExpeditions } from './social.rig';

// Leitung im echten Dienst: Anmeldung, Datenbank und WebSocket sind echt, die Mission ist nachgebaut.
afterEach(cleanup);
const missions: Missions = { create: (env) => new FakeExpeditions(env), routes: (t, e) => [['POST expedition', async (c) => { const l = await c.login(), h = await c.json<{ ticket: string; spec: { regionId: 'woods'; difficulty: 'wanderer' } }>(), who = t.take(h.ticket, String(l.accountId)); if (!who) return { error: 'vorbei' }; const m = await e.adopt(who.owner, who.others, h as never); return typeof m === 'string' ? { error: m } : { runId: m.id }; }]] };
const service = async (o: { home?: string; web?: string } = {}) => { let rooms!: Rooms; const s = await serve({ ...o, createRooms: async (d) => { const r = await openRooms(d, missions); rooms = r.rooms; return r; } }); return { ...s, line: rooms }; };
type Service = Awaited<ReturnType<typeof service>>; type Msg = RoomServerMsg | SocialServerMsg;
const until = async (f: () => unknown, ms = 10_000) => { for (const end = Date.now() + ms; !f(); ) { if (Date.now() > end) throw new Error(`Zeit um: ${f}`); await new Promise((r) => setTimeout(r, 10)); } };
async function player(s: Service, name: string, b = browser(s.url)) {
  const p = profile(name, 'guardian'), id = p.characters[0]!.id; expect((await b.json('POST', 'api/register', { name, password: PASSWORD })).status).toBe(201); expect((await b.put(0, envelope(p))).status).toBe(200);
  const me = { b, name, id: '', msgs: [] as Msg[], ws: null as WebSocket | null, closed: false, send(m: object) { me.ws!.send(JSON.stringify(m)); }, all<T extends Msg['t']>(t: T) { return me.msgs.filter((m) => m.t === t) as Extract<Msg, { t: T }>[]; }, last<T extends Msg['t']>(t: T) { return me.all(t).at(-1); }, get party() { return me.last('party')?.party ?? null; },
    presence(where: string, more = {}) { me.send({ t: 'presence', where, characterId: id, companion: 'c_healer', ...more }); },
    async connect(at: Service = s) { const w = new WebSocket(`ws://127.0.0.1:${at.port}/Eclipse/api/raum`, { headers: { origin: ORIGIN, cookie: b.cookie } }); me.ws = w; me.msgs = []; me.closed = false; w.on('message', (d, bin) => { if (!bin) me.msgs.push(JSON.parse(String(d))); }); w.on('close', () => { me.closed = true; }); await new Promise((ok, no) => { w.on('open', ok); w.on('error', no); }); me.send({ t: 'hello', v: ROOM_PROTOCOL, build: at.build }); await until(() => me.last('social')); me.id = me.last('welcome')!.accountId; return me; } };
  return me.connect();
}
const pair = async (s: Service) => { const a = await player(s, 'Mira'), b = await player(s, 'Nyx'); a.presence('hub'); b.presence('hub'); await until(() => a.last('hub') && b.last('hub') && (a.all('hub.in').length || a.last('hub')!.visitors.length)); a.send({ t: 'invite', id: b.id }); await until(() => b.last('invited')); b.send({ t: 'invite.answer', id: b.last('invited')!.invite.id, yes: true }); await until(() => a.party && b.party); return { a, b }; };

describe('Zusammenspiel im echten Dienst', () => {
  it('führt durch Zuflucht, Gruppe, Übergabe und Abmeldung', async () => {
    const s = await service(), { a, b } = await pair(s); expect((await a.b.json('GET', 'api/status')).body.rooms).toEqual({ open: 0, max: 4 }); a.send({ t: 'move', x: 50, z: 50, f: 1 }); await until(() => b.last('hub.move')); a.send({ t: 'invite.link' }); await until(() => a.last('invite.link')); expect(a.last('invite.link')!.url).toMatch(new RegExp(`^${ORIGIN}/Eclipse/\\?mit=`));
    a.presence('run', { region: 'woods', difficulty: 'wanderer' }); await until(() => b.party?.run?.solo); b.send({ t: 'join', v: true }); await until(() => a.last('handover')); const h = { ticket: a.last('handover')!.ticket, spec: { regionId: 'woods', difficulty: 'wanderer' } }; expect((await b.b.json('POST', 'api/expedition', h)).body).toEqual({ error: 'vorbei' }); expect((await browser(s.url).json('POST', 'api/expedition', h)).status).toBe(401); expect((await a.b.json('POST', 'api/expedition', h)).body).toEqual({ runId: 'm1' }); await until(() => b.party?.members.every((m) => m.inRun)); expect((await a.b.json('GET', 'api/status')).body.rooms).toEqual({ open: 1, max: 4 });
    expect((await b.b.json('POST', 'api/logout', {})).status).toBeLessThan(300); await until(() => b.closed); expect(b.last('refuse')!.code).toBe('unauthorized'); await until(() => a.party!.members[1]!.online === false); expect(a.closed).toBe(false);
  }, 30_000);
  it('hält die Gruppe über eine Erneuerung', async () => {
    const s = await service(), { a, b } = await pair(s); await s.stop(); await until(() => a.closed && b.closed); const n = await service({ home: s.home, web: `${s.home}/web` }); expect(n.line.stats.parties).toBe(1); await a.connect(n); expect(a.party!.members.map((m) => m.online)).toEqual([true, false]); await b.connect(n); await until(() => a.party!.members.every((m) => m.online)); expect(b.party!.lead).toBe(a.id);
  }, 30_000);
  it('nimmt ein gelöschtes Konto sofort überall heraus', async () => { const s = await service(), { a, b } = await pair(s); expect((await a.b.json('POST', 'api/delete-account', { password: PASSWORD })).status).toBe(204); await until(() => a.closed && b.last('hub.out') && b.last('party')!.party === null); expect(s.line.society.people.all.size).toBe(1); }, 30_000);
  it('zeigt dem Betreiber Meldungen, schaltet stumm, und schreibt weder Namen noch Nachrichten ins Protokoll', async () => {
    const s = await service(), { a, b } = await pair(s), path = `${s.home}/lauf/x.sock`, admin = await startAdmin(path, s); a.send({ t: 'chat', ch: 'near', text: 'streng geheim' }); await until(() => b.last('chat')); b.send({ t: 'report', id: a.id, reason: 'insult' }); await until(() => b.all('notice').some((n) => n.text.startsWith('Danke'))); const [r] = await askAdmin<{ name: string; lines: { text: string }[] }[]>(path, { cmd: 'meldungen' }); expect(r).toMatchObject({ name: 'Mira', by: 'Nyx', lines: [{ ch: 'near', text: 'streng geheim' }] });
    const m = await askAdmin<{ until: number }>(path, { cmd: 'stumm', name: 'mira', stunden: 3 }); expect(m.until).toBeGreaterThan(Date.now() + 10_000_000); a.send({ t: 'chat', ch: 'near', text: 'noch was' }); await until(() => a.last('sorry')); expect((a.last('sorry') as unknown as { code: string }).code).toBe('muted'); expect(await askAdmin(path, { cmd: 'stumm', name: 'mira', stunden: 0 })).toEqual({ until: 0 }); await expect(askAdmin(path, { cmd: 'stumm', name: 'niemand', stunden: 1 })).rejects.toThrow('Kein Konto'); await expect(askAdmin(path, { cmd: 'stumm', name: 'mira', stunden: -1 })).rejects.toThrow('Dauer'); admin.close();
    await s.stop(); const log = (await import('node:fs')).readFileSync(s.at.log, 'utf8'); expect(log).toContain('stumm'); expect(log).not.toMatch(/Mira|Nyx|geheim/i);
  }, 30_000);
});
