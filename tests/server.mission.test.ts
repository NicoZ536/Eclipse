import { afterEach, describe, expect, it } from 'vitest';
import { gzipSync } from 'node:zlib';
import { WebSocket } from 'ws';
import { LIMITS, ROOM_PROTOCOL, type RoomServerMsg } from '../src/contracts/net';
import type { ClassId } from '../src/contracts/ids';
import type { MapSpec } from '../src/contracts/sim';
import type { Handover, SocialServerMsg } from '../src/contracts/social';
import { World } from '../src/sim/World';
import { giveHandover } from '../src/sim/world/handover';
import { quiet } from '../src/sim/world/quiet';
import type { MissionList } from '../server/rooms/Expeditions';
import { openRooms } from '../server/rooms';
import { heroOf } from '../server/rooms/hero';
import type { Rooms } from '../server/rooms/Rooms';
import { item } from './meta.helpers';
import { ORIGIN, PASSWORD, browser, cleanup, envelope, profile, serve } from './server.kit';

// Gruppe und Mission im echten Dienst: Anmeldung, Datenbank, WebSocket und Welt sind echt, nur der Browser ist nachgebildet.
afterEach(cleanup);
type Msg = RoomServerMsg | SocialServerMsg;
const service = async (o: { home?: string; web?: string } = {}) => { let rooms!: Rooms; const s = await serve({ ...o, createRooms: async (d) => { const r = await openRooms(d); rooms = r.rooms; return r; } }); return { ...s, line: rooms, get worlds() { return (rooms.expeditions as MissionList).worlds(); } }; };
type Service = Awaited<ReturnType<typeof service>>;
const until = async (f: () => unknown, ms = 15_000) => { for (const end = Date.now() + ms; !f(); ) { if (Date.now() > end) throw new Error(`Zeit um: ${f}`); await new Promise((r) => setTimeout(r, 15)); } };
const dial = (s: Service, path: string, headers: Record<string, string>) => new Promise<WebSocket | number>((ok) => { const w = new WebSocket(`ws://127.0.0.1:${s.port}${path}`, { headers }); w.on('open', () => ok(w)); w.on('unexpected-response', (_q, r) => { ok(r.statusCode ?? 0); r.resume(); w.terminate(); }); w.on('error', () => ok(0)); });
/** Konto mit einem Charakter und seiner Leitung */
async function player(s: Service, name: string, cls: ClassId, b = browser(s.url)) {
  const p = profile(name, cls); expect((await b.json('POST', 'api/register', { name, password: PASSWORD })).status).toBe(201); expect((await b.put(0, envelope(p))).status).toBe(200);
  const me = { b, name, hero: p.characters[0]!.id, id: '', msgs: [] as Msg[], ws: null as WebSocket | null, closed: false,
    async connect(at: Service = s) { const w = await dial(at, '/Eclipse/api/raum', { origin: ORIGIN, cookie: b.cookie }); if (typeof w === 'number') throw new Error(String(w)); me.ws = w; me.msgs = []; me.closed = false; w.on('close', () => { me.closed = true; }); w.on('message', (d, bin) => { if (bin) return; const m = JSON.parse(String(d)) as Msg; me.msgs.push(m); if (m.t === 'start') me.send({ t: 'entered', session: m.session }); }); me.send({ t: 'hello', v: ROOM_PROTOCOL, build: at.build }); await until(() => me.last('social')); me.id = me.last('welcome')!.accountId; return me; },
    send(m: object) { me.ws!.send(JSON.stringify(m)); }, all<T extends Msg['t']>(t: T) { return me.msgs.filter((m) => m.t === t) as Extract<Msg, { t: T }>[]; }, last<T extends Msg['t']>(t: T) { return me.all(t).at(-1); }, get party() { return me.last('party')?.party ?? null; },
    presence(where: string, more = {}) { me.send({ t: 'presence', where, characterId: me.hero, companion: 'c_healer', ...more }); },
    save: async () => (await s.helper.profile((await s.helper.credentials({ name }))!.id)).profile, rev: async () => Number(/\d+/.exec((await b.json('GET', 'api/save')).headers.get('etag')!)![0]),
  }; return me.connect();
}
type P = Awaited<ReturnType<typeof player>>;
async function pair(s: Service) {
  const a = await player(s, 'Mira', 'guardian'), b = await player(s, 'Nyx', 'guardian'); a.presence('hub'); b.presence('hub'); await until(() => a.last('hub') && b.last('hub') && (a.all('hub.in').length || a.last('hub')!.visitors.length)); a.send({ t: 'invite', id: b.id }); await until(() => b.last('invited')); b.send({ t: 'invite.answer', id: b.last('invited')!.invite.id, yes: true }); await until(() => a.party && b.party); return { a, b };
}
async function depart(s: Service, a: P, b: P) {
  a.send({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); await until(() => b.last('embark')); b.send({ t: 'embark.answer', yes: true }); await until(() => a.last('start') && b.last('start')); const w = s.worlds[0]!; await until(() => w.players.every((p) => !p.mem.absent)); for (const p of w.players) { const l = w.lootOf(p.id); l.xp = 500; l.resources.gold = 300; } return w;
}

describe('Leitung und Mission im echten Dienst', () => {
  it('nennt jedem die genaue Karte, sobald sie feststeht: beim Sieg vor dem Gang und beim Wunsch dazuzukommen', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b); 
    w.state.run.onward = 'valtheris'; w.endRun(true); await until(() => a.last('aim') && b.last('aim')); const next = a.last('aim')!.spec!; expect(b.last('aim')!.spec).toEqual(next); expect(next).toMatchObject({ regionId: 'valtheris', tunnel: { from: 'woods' } }); expect([a.all('booked').length, a.all('start').length], 'noch steht der Sieg im Bild').toEqual([0, 1]);
    await until(() => a.all('start').length === 2 && b.all('start').length === 2); for (const p of [a, b]) expect(p.last('start')!.spec).toEqual(next); expect(s.worlds[0]!.map.seed).toBe(next.seed);
    b.send({ t: 'leave' }); await until(() => b.last('left')); b.presence('hub'); b.send({ t: 'join', v: true }); await until(() => b.all('aim').length === 2); expect(b.last('aim')!.spec).toMatchObject({ regionId: 'valtheris', seed: next.seed });
  });
  it('prüft Weg, Ursprung und Anmeldung, bevor die Verbindung steht, mit und ohne Unterpfad', async () => {
    const s = await service(), { b } = await player(s, 'Mira', 'guardian'), ok = { origin: ORIGIN, cookie: b.cookie }; expect(await dial(s, '/Eclipse/api/anders', ok)).toBe(404); expect(await dial(s, '/Eclipse/api/raum', { ...ok, origin: 'https://fremd.example' })).toBe(403); expect(await dial(s, '/Eclipse/api/raum', { cookie: b.cookie })).toBe(403); expect(await dial(s, '/Eclipse/api/raum', { origin: ORIGIN })).toBe(401);
    for (const p of ['/Eclipse/api/raum', '/api/raum']) { const w = (await dial(s, p, ok)) as WebSocket; expect(w).toBeInstanceOf(WebSocket); w.terminate(); }
  });
  it('trennt bei überlangen Rahmen und nennt einer alten Seite den Grund', async () => {
    const s = await service(), p = await player(s, 'Mira', 'guardian'); p.ws!.on('error', () => {}); p.ws!.send('x'.repeat(LIMITS.textBytes + 1)); await until(() => p.closed);
    const w = (await dial(s, '/Eclipse/api/raum', { origin: ORIGIN, cookie: p.b.cookie })) as WebSocket, got: any[] = []; let end = 0; w.on('message', (d) => got.push(JSON.parse(String(d)))); w.on('close', (c) => { end = c; }); w.send(JSON.stringify({ t: 'hello', v: ROOM_PROTOCOL, build: 'alt' })); await until(() => end); expect(got[0]).toMatchObject({ t: 'refuse', code: 'outdated' }); expect(end).toBe(1000);
  });
  it('rechnet einen gemeinsamen Lauf ab: Der Server schreibt jedem seinen Anteil ins Konto', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b), info = (await a.b.json('GET', 'api/status')).body; expect(info.rooms).toEqual({ open: 1, max: 4 }); w.endRun(true); await until(() => a.last('booked') && b.last('booked'), 20_000);
    for (const p of [a, b]) { const q = await p.save(), r = p.last('booked')!.receipt; expect(r.summary).toMatchObject({ victory: true }); expect(q.characters[0]!.stats.runs).toBe(1); expect(q.resources.gold).toBeGreaterThan(0); const { headers } = await p.b.json('GET', 'api/save'); expect(headers.get('etag')).toBe(`"${r.rev}"`); }
    await until(() => s.line.stats.runs === 0 && a.party?.run === null); expect(a.all('start').length).toBe(1); // die Gruppe bleibt, jeder steht wieder in seiner eigenen Zuflucht
  }, 40_000);
  it('legt Funde sofort an, nimmt nur eigene an und behält sie nach einer Niederlage', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b), [pa, pb] = w.players, helm = item({ slot: 'helm', rarity: 'epic' }), foreign = item({ slot: 'helm', rarity: 'legendary' }), more = Array.from({ length: 5 }, () => item({ rarity: 'rare' })); w.lootOf(pa!.id).items.push(helm, ...more); w.lootOf(pb!.id).items.push(foreign);
    const { rev } = a, ask = async (uid: string, r: number, slot?: any) => { a.msgs = a.msgs.filter((m) => m.t !== 'worn'); a.send({ t: 'wear', uid, slot, rev: r }); await until(() => a.last('worn')); return a.last('worn')!; };
    expect((await ask(foreign.uid, await rev())).ok).toBe(false); expect((await ask('erfunden', await rev())).ok).toBe(false); expect(await ask(helm.uid, 99)).toMatchObject({ ok: false, stale: true }); const hp = pa!.stats.maxHp, old = await rev(), r = await ask(helm.uid, old, 'helm'); expect(r).toMatchObject({ ok: true, rev: old + 1 });
    expect((await a.save()).characters[0]!.equipment.helm!.uid).toBe(helm.uid); expect(pa!.setup!.stats).not.toEqual({}); expect(pa!.stats.maxHp + pa!.stats.armor).toBeGreaterThan(hp); expect(w.lootOf(pa!.id).claimed).toEqual([helm.uid]); expect(await ask(helm.uid, old)).toMatchObject({ ok: true });
    a.send({ t: 'leave' }); await until(() => a.last('booked')); const q = await a.save(), all = [...Object.values(q.characters[0]!.equipment), ...q.characters[0]!.inventory].map((i) => i!.uid); expect(q.characters[0]!.equipment.helm!.uid).toBe(helm.uid); expect(new Set(all).size).toBe(all.length); expect(all).not.toContain(foreign.uid); const { summary } = a.last('booked')!.receipt; expect(summary.itemsWorn).toHaveLength(1); expect(summary.itemsKept.map((i) => i.uid).sort()).toEqual(more.map((i) => i.uid).sort()); expect(summary.itemsLost).toBe(0); for (const i of more) expect(all).toContain(i.uid);
  }, 40_000);
  it('legt einen angelegten Fund zurück in die Beute, wenn während der Reise ein älterer Stand gewählt wird', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b), l = () => w.lootOf(w.players[0]!.id), helm = item({ slot: 'helm', rarity: 'epic' }), old = await a.save(); l().items.push(helm); a.send({ t: 'wear', uid: helm.uid, rev: 1 }); await until(() => a.last('worn')?.ok); expect(l().claimed).toEqual([helm.uid]);
    const put = await a.b.put(2, envelope(old), { 'x-save-reason': 'resolve' }); expect(put.status).toBe(200); a.send({ t: 'hero', characterId: a.hero, companion: 'c_healer', rev: put.body.rev }); await until(() => l().claimed?.length === 0); expect(l().items.some((i) => i.uid === helm.uid)).toBe(true);
    a.msgs = []; a.send({ t: 'wear', uid: helm.uid, rev: put.body.rev }); await until(() => a.last('worn')); expect(a.last('worn')).toMatchObject({ ok: true }); a.send({ t: 'leave' }); await until(() => a.last('booked')); const c = (await a.save()).characters[0]!; expect(c.equipment.helm!.uid).toBe(helm.uid); expect(c.inventory.some((i) => i.uid === helm.uid)).toBe(false);
  }, 40_000);
  it('hält Angelegtes und Gefundenes über Absturz und Neustart des Dienstes', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b), helm = item({ slot: 'helm' }), boots = item({ slot: 'boots' }); w.lootOf(w.players[0]!.id).items.push(helm, boots); a.send({ t: 'wear', uid: helm.uid, rev: 1 }); await until(() => a.last('worn')?.ok); await s.stop();
    const n = await service({ home: s.home, web: `${s.home}/web` }), id = (await n.helper.credentials({ name: 'Mira' }))!.id, c = (await n.helper.profile(id)).profile.characters[0]!; expect(c.equipment.helm!.uid).toBe(helm.uid); expect(c.inventory.filter((i) => i.uid === boots.uid)).toHaveLength(1); expect(c.inventory.some((i) => i.uid === helm.uid)).toBe(false);
  }, 40_000);
  it('trennt nach dem Abmelden genau dieses Gerät', async () => { const s = await service(), { a, b } = await pair(s); expect((await b.b.json('POST', 'api/logout', {})).status).toBeLessThan(300); await until(() => b.closed); expect(b.last('refuse')?.code).toBe('unauthorized'); expect(a.closed).toBe(false); await until(() => a.party!.members[1]!.online === false); });
  it('verbucht beim Anhalten laufende Missionen und hält die Gruppe über den Neustart', async () => {
    const s = await service(), { a, b } = await pair(s); await depart(s, a, b); await s.stop(); await until(() => a.closed && b.closed); expect(a.last('booked')!.receipt.summary).toMatchObject({ disconnected: true, kept: { gold: 300 } });
    const n = await service({ home: s.home, web: `${s.home}/web` }); await b.connect(n); expect(b.last('welcome')!.seated).toBe(false); await a.connect(n); await until(() => a.party?.members.every((x) => x.online)); a.presence('hub'); b.presence('hub'); await until(() => a.last('hub') && b.last('hub')); await depart(n, a, b); expect(n.worlds.length).toBe(1); const again = browser(n.url); again.cookie = b.b.cookie; expect((await again.json('GET', 'api/runs/unseen')).body).toHaveLength(1);
  }, 40_000);
});

describe('Dazukommen in eine allein begonnene Mission', () => {
  /** Alleinlauf im Browser: zwei Räume geschafft, Beute in der Tasche */
  async function solo(a: P) {
    const h = heroOf(await a.save(), a.hero, 1); if (typeof h === 'string') throw new Error(h); const spec: MapSpec = { regionId: 'woods', seed: 77, difficulty: 'wanderer', buildings: { ...h.base.buildings } }, w = new World(spec), me = w.addPlayer(h.setup), start = w.map.rooms.find((r) => r.type === 'start')!, next = w.map.rooms.find((r) => r.id === start.links[0])!, find = item({ slot: 'helm', rarity: 'rare', itemLevel: 1 }); for (let i = 0; i < 30; i++) w.step();
    w.state.run.time = w.state.time = 90; w.state.run.discovered = [start.id, next.id]; w.state.run.cleared = [next.id]; w.mem.spawned[next.id] = true; const l = w.lootOf(me.id); l.xp = 120; l.resources.gold = 40; l.items.push(find); expect(quiet(w)).toBe(true); return { w, me, next, find };
  }
  it('Einladung, Ticket, Umzug, Sieg: bei beiden genau einmal verbucht', async () => {
    const s = await service(), a = await player(s, 'Mira', 'guardian'), b = await player(s, 'Nyx', 'guardian'); a.send({ t: 'friend', do: 'ask', name: 'Nyx' }); await until(() => b.last('social')!.state.incoming.length); b.send({ t: 'friend', do: 'accept', id: a.id }); await until(() => a.last('social')!.state.friends.length);
    const { w, me, next, find } = await solo(a); a.presence('run', { region: 'woods', difficulty: 'wanderer' }); b.presence('hub'); await until(() => b.last('hub')); a.send({ t: 'invite', id: b.id }); await until(() => b.last('invited')); expect(b.last('invited')!.invite.region).toBe('woods'); b.send({ t: 'invite.answer', id: b.last('invited')!.invite.id, yes: true }); await until(() => a.last('handover')); const { ticket } = a.last('handover')!;
    const h: Handover = { v: 1, ticket, characterId: a.hero, rev: 1, openRun: 'lauf-7', ...giveHandover(w, me.id) }, post = (x: unknown, who = a) => who.b.json('POST', 'api/expedition', gzipSync(JSON.stringify(x)), { 'content-encoding': 'gzip', 'content-type': 'application/json' }), known = async (run = 'lauf-7', who = a) => (await who.b.json('GET', `api/expedition?ticket=${ticket}&run=${run}`)).body;
    expect((await browser(s.url).json('POST', 'api/expedition', h)).status).toBe(401); expect((await post(h, b)).status).toBe(409); expect((await post({ ...h, v: 2 })).status).toBe(400); expect((await post({ ...h, ticket: 'erfunden' })).status).toBe(409); expect((await post('x'.repeat(300_000))).status).toBe(413); expect(await known()).toEqual({ known: false }); expect(s.worlds.length).toBe(0);
    const r = await post(h); expect(r.status).toBe(200); const { runId } = r.body; await until(() => a.last('start') && b.last('start')); expect(await known()).toEqual({ known: true, runId }); expect(await known('lauf-7', b)).toEqual({ known: false }); expect((await post(h)).body).toEqual({ runId }); expect(s.worlds.length).toBe(1); expect(a.last('start')!.spec.seed).toBe(77);
    const n = s.worlds[0]!, [pa, pb] = n.players; await until(() => n.players.every((p) => !p.mem.absent)); expect(n.players.map((p) => [p.name, p.tint ?? 0])).toEqual([['Mira', 0], ['Nyx', 1]]); expect(n.state.run.cleared).toEqual([next.id]); expect(n.lootOf(pa!.id)).toMatchObject({ xp: 120, resources: { gold: 40 } }); expect(n.lootOf(pb!.id).items).toEqual([]); await until(() => b.party?.members.every((m) => m.inRun));
    n.lootOf(pb!.id).resources.gold = 100; n.endRun(true); await until(() => a.last('booked') && b.last('booked'), 20_000); await until(() => s.line.stats.runs === 0);
    for (const p of [a, b]) { const q = await p.save(); expect(q.characters[0]!.stats).toMatchObject({ runs: 1, victories: 1 }); expect((await p.b.json('GET', 'api/runs/unseen')).body).toHaveLength(1); expect(p.all('booked').length).toBe(1); } const q = await a.save(); expect([...q.characters[0]!.inventory, ...Object.values(q.characters[0]!.equipment)].filter((x) => x?.uid === find.uid)).toHaveLength(1); expect(q.openRun).toBeUndefined();
    expect((await post(h)).body, 'auch nach der Abrechnung gilt dieselbe Mission nicht noch einmal').toEqual({ runId }); expect(s.worlds.length).toBe(0); expect(await known()).toEqual({ known: true, runId });
  }, 60_000);
  it('scheitert der Umzug, bleibt alles beim Browser und der Wunsch bestehen', async () => {
    const s = await service(), { a, b } = await pair(s), { w, me } = await solo(a); a.presence('run', { region: 'woods', difficulty: 'wanderer' }); await until(() => b.party?.run?.solo); b.send({ t: 'join', v: true }); await until(() => a.last('handover')); const h: Handover = { v: 1, ticket: a.last('handover')!.ticket, characterId: 'fremd', rev: 1, openRun: 'lauf-8', ...giveHandover(w, me.id) };
    const r = await a.b.json('POST', 'api/expedition', h); expect(r.status).toBe(409); expect(r.body.message).toMatch(/spielst einfach weiter/); expect((await a.b.json('GET', 'api/expedition?ticket=x&run=lauf-8')).body).toEqual({ known: false }); expect(s.worlds.length).toBe(0); await until(() => a.all('handover').length > 1, 20_000); expect((await a.b.json('POST', 'api/expedition', { ...h, characterId: a.hero, ticket: a.last('handover')!.ticket })).status).toBe(200); await until(() => b.last('start'));
  }, 60_000);
});
