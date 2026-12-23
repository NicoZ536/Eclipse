import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { LIMITS, ROOM_PROTOCOL, type RoomClientMsg, type RoomServerMsg } from '../src/contracts/net';
import type { ClassId } from '../src/contracts/ids';
import { openRooms } from './rooms.open';
import type { Rooms } from './rooms.host';
import type { RoomPort } from '../server/ports';
import { item } from './meta.helpers';
import { ORIGIN, PASSWORD, browser, cleanup, envelope, profile, serve } from './server.kit';

// Mission (`Room`) im echten Dienst, über den Prüfwirt; die Leitung selbst prüft server.social.test.ts.
// Räume im echten Dienst: Anmeldung, Datenbank und WebSocket sind echt, nur der Browser ist nachgebildet.
afterEach(cleanup);
const service = async (o: { home?: string; web?: string } = {}) => { let live!: RoomPort & { rooms: Rooms }; const s = await serve({ ...o, createRooms: async (d) => (live = await openRooms(d)) }); return { ...s, rooms: live.rooms }; };
type Service = Awaited<ReturnType<typeof service>>;
const until = async (f: () => unknown, ms = 15_000) => { for (const end = Date.now() + ms; !f(); ) { if (Date.now() > end) throw new Error(`Zeit um: ${f}`); await new Promise((r) => setTimeout(r, 15)); } };
const dial = (s: Service, path: string, headers: Record<string, string>) => new Promise<WebSocket | number>((ok) => { const w = new WebSocket(`ws://127.0.0.1:${s.port}${path}`, { headers }); w.on('open', () => ok(w)); w.on('unexpected-response', (_q, r) => { ok(r.statusCode ?? 0); r.resume(); w.terminate(); }); w.on('error', () => ok(0)); });
/** Konto mit einem Charakter und einer Raumverbindung */
async function player(s: Service, name: string, cls: ClassId, b = browser(s.url)) {
  const p = profile(name, cls); if (!b.cookie) { expect((await b.json('POST', 'api/register', { name, password: PASSWORD })).status).toBe(201); expect((await b.put(0, envelope(p))).status).toBe(200); }
  const me = { b, id: p.characters[0]!.id, msgs: [] as RoomServerMsg[], ws: null as WebSocket | null, closed: false,
    async connect(at: Service = s) { const w = await dial(at, '/Eclipse/api/raum', { origin: ORIGIN, cookie: b.cookie }); if (typeof w === 'number') throw new Error(String(w)); me.ws = w; me.msgs = []; me.closed = false; w.on('close', () => { me.closed = true; }); w.on('message', (d, bin) => { if (bin) return; const m = JSON.parse(String(d)) as RoomServerMsg; me.msgs.push(m); if (m.t === 'start') me.send({ t: 'entered', session: m.session }); }); me.send({ t: 'hello', v: ROOM_PROTOCOL, build: at.build }); await until(() => me.last('welcome')); return me; },
    send(m: RoomClientMsg) { me.ws!.send(JSON.stringify(m)); }, last<T extends RoomServerMsg['t']>(t: T) { return me.msgs.filter((m) => m.t === t).at(-1) as Extract<RoomServerMsg, { t: T }> | undefined; }, get room() { return me.last('room')?.room; },
    save: async () => { const { profile: q } = await s.helper.profile((await s.helper.credentials({ name }))!.id); return q; },
  }; return me;
}
async function pair(s: Service) {
  const a = await (await player(s, 'Mira', 'guardian')).connect(), b = await (await player(s, 'Nyx', 'shade')).connect(); a.send({ t: 'open', characterId: a.id, companion: 'c_healer' }); await until(() => a.room);
  b.send({ t: 'join', code: a.room!.code, characterId: b.id, companion: 'c_healer' }); await until(() => b.room); return { a, b };
}
async function depart(s: Service, a: Awaited<ReturnType<typeof player>>, b: typeof a) {
  a.send({ t: 'ready', v: true }); b.send({ t: 'ready', v: true }); await until(() => a.room?.phase === 'hub' && a.room.seats.every((x) => x.inWorld)); a.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await until(() => a.room?.phase === 'run' && a.room.seats.every((x) => x.inWorld));
  const w = [...s.rooms.rooms.values()][0]!.world!.world; for (const p of w.players) { const l = w.lootOf(p.id); l.xp = 500; l.resources.gold = 300; } return w;
}

describe('Raumverbindung im echten Dienst', () => {
  it('prüft Weg, Ursprung und Anmeldung, bevor die Verbindung steht, mit und ohne Unterpfad', async () => {
    const s = await service(), { b } = await player(s, 'Mira', 'guardian'), ok = { origin: ORIGIN, cookie: b.cookie }; expect(await dial(s, '/Eclipse/api/anders', ok)).toBe(404); expect(await dial(s, '/Eclipse/api/raum', { ...ok, origin: 'https://fremd.example' })).toBe(403); expect(await dial(s, '/Eclipse/api/raum', { cookie: b.cookie })).toBe(403); expect(await dial(s, '/Eclipse/api/raum', { origin: ORIGIN })).toBe(401);
    for (const p of ['/Eclipse/api/raum', '/api/raum']) { const w = (await dial(s, p, ok)) as WebSocket; expect(w).toBeInstanceOf(WebSocket); w.terminate(); }
  });
  it('trennt bei überlangen Rahmen und nennt einer alten Seite den Grund', async () => {
    const s = await service(), p = await (await player(s, 'Mira', 'guardian')).connect(); p.ws!.on('error', () => {}); p.ws!.send('x'.repeat(LIMITS.textBytes + 1)); await until(() => p.closed);
    const w = (await dial(s, '/Eclipse/api/raum', { origin: ORIGIN, cookie: p.b.cookie })) as WebSocket, got: any[] = []; let end = 0; w.on('message', (d) => got.push(JSON.parse(String(d)))); w.on('close', (c) => { end = c; }); w.send(JSON.stringify({ t: 'hello', v: ROOM_PROTOCOL, build: 'alt' })); await until(() => end); expect(got[0]).toMatchObject({ t: 'refuse', code: 'outdated' }); expect(end).toBe(1000);
  });
  it('rechnet einen gemeinsamen Lauf ab: Der Server schreibt jedem seinen Anteil ins Konto', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b), info = (await a.b.json('GET', 'api/status')).body; expect(info.rooms).toEqual({ open: 1, max: 4 }); w.endRun(true); await until(() => a.last('booked') && b.last('booked'), 20_000);
    for (const p of [a, b]) { const q = await p.save(), r = p.last('booked')!.receipt; expect(r.summary).toMatchObject({ victory: true }); expect(q.characters[0]!.stats.runs).toBe(1); expect(q.resources.gold).toBeGreaterThan(0); const { headers } = await p.b.json('GET', 'api/save'); expect(headers.get('etag')).toBe(`"${r.rev}"`); }
    await until(() => a.room?.phase === 'hub');
  }, 40_000);
  it('legt Funde sofort an, nimmt nur eigene an und behält sie nach einer Niederlage', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b), [pa, pb] = w.players, helm = item({ slot: 'helm', rarity: 'epic' }), foreign = item({ slot: 'helm', rarity: 'legendary' }), more = Array.from({ length: 5 }, () => item({ rarity: 'rare' })); w.lootOf(pa!.id).items.push(helm, ...more); w.lootOf(pb!.id).items.push(foreign);
    const rev = async () => Number(/\d+/.exec((await a.b.json('GET', 'api/save')).headers.get('etag')!)![0]), ask = async (uid: string, r: number, slot?: any) => { a.msgs = a.msgs.filter((m) => m.t !== 'worn'); a.send({ t: 'wear', uid, slot, rev: r }); await until(() => a.last('worn')); return a.last('worn')!; };
    expect((await ask(foreign.uid, await rev())).ok).toBe(false); expect((await ask('erfunden', await rev())).ok).toBe(false); expect(await ask(helm.uid, 99)).toMatchObject({ ok: false, stale: true }); const hp = pa!.stats.maxHp, old = await rev(), r = await ask(helm.uid, old, 'helm'); expect(r).toMatchObject({ ok: true, rev: old + 1 });
    expect((await a.save()).characters[0]!.equipment.helm!.uid).toBe(helm.uid); expect(pa!.setup!.stats).not.toEqual({}); expect(pa!.stats.maxHp + pa!.stats.armor).toBeGreaterThan(hp); expect(w.lootOf(pa!.id).claimed).toEqual([helm.uid]); expect(await ask(helm.uid, old)).toMatchObject({ ok: true });
    a.send({ t: 'leave' }); await until(() => a.last('booked')); const q = await a.save(), all = [...Object.values(q.characters[0]!.equipment), ...q.characters[0]!.inventory].map((i) => i!.uid); expect(q.characters[0]!.equipment.helm!.uid).toBe(helm.uid); expect(new Set(all).size).toBe(all.length); expect(all).not.toContain(foreign.uid); const { summary } = a.last('booked')!.receipt; expect(summary.itemsWorn).toHaveLength(1); expect(summary.itemsKept.map((i) => i.uid).sort()).toEqual(more.map((i) => i.uid).sort()); expect(summary.itemsLost).toBe(0); for (const i of more) expect(all).toContain(i.uid);
  }, 40_000);
  it('legt einen angelegten Fund zurück in die Beute, wenn während der Reise ein älterer Stand gewählt wird', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b), l = () => w.lootOf(w.players[0]!.id), helm = item({ slot: 'helm', rarity: 'epic' }), old = await a.save(); l().items.push(helm); a.send({ t: 'wear', uid: helm.uid, rev: 1 }); await until(() => a.last('worn')?.ok); expect(l().claimed).toEqual([helm.uid]);
    const put = await a.b.put(2, envelope(old), { 'x-save-reason': 'resolve' }); expect(put.status).toBe(200); a.send({ t: 'hero', characterId: a.id, companion: 'c_healer', rev: put.body.rev }); await until(() => l().claimed?.length === 0); expect(l().items.some((i) => i.uid === helm.uid)).toBe(true);
    a.msgs = []; a.send({ t: 'wear', uid: helm.uid, rev: put.body.rev }); await until(() => a.last('worn')); expect(a.last('worn')).toMatchObject({ ok: true }); a.send({ t: 'leave' }); await until(() => a.last('booked')); const c = (await a.save()).characters[0]!; expect(c.equipment.helm!.uid).toBe(helm.uid); expect(c.inventory.some((i) => i.uid === helm.uid)).toBe(false);
  }, 40_000);
  it('hält Angelegtes und Gefundenes über Absturz und Neustart des Dienstes', async () => {
    const s = await service(), { a, b } = await pair(s), w = await depart(s, a, b), helm = item({ slot: 'helm' }), boots = item({ slot: 'boots' }); w.lootOf(w.players[0]!.id).items.push(helm, boots); a.send({ t: 'wear', uid: helm.uid, rev: 1 }); await until(() => a.last('worn')?.ok); await s.stop();
    const n = await service({ home: s.home, web: `${s.home}/web` }), id = (await n.helper.credentials({ name: 'Mira' }))!.id, c = (await n.helper.profile(id)).profile.characters[0]!; expect(c.equipment.helm!.uid).toBe(helm.uid); expect(c.inventory.filter((i) => i.uid === boots.uid)).toHaveLength(1); expect(c.inventory.some((i) => i.uid === helm.uid)).toBe(false);
  }, 40_000);
  it('trennt nach dem Abmelden genau dieses Gerät', async () => { const s = await service(), { a, b } = await pair(s); expect((await b.b.json('POST', 'api/logout', {})).status).toBeLessThan(300); await until(() => b.closed); expect(b.last('refuse')?.code).toBe('unauthorized'); expect(a.closed).toBe(false); await until(() => a.room!.seats[1]!.online === false); });
  it('verbucht beim Anhalten laufende Expeditionen und hält den Raum über den Neustart', async () => {
    const s = await service(), { a, b } = await pair(s); await depart(s, a, b); const code = a.room!.code; await s.stop(); await until(() => a.closed && b.closed); expect(a.last('booked')!.receipt.summary).toMatchObject({ disconnected: true, kept: { gold: 300 } });
    const n = await service({ home: s.home, web: `${s.home}/web` }); expect([...n.rooms.rooms.keys()]).toEqual([code]); await b.connect(n); expect(b.last('welcome')!.seated).toBe(true); await until(() => b.room?.code === code); expect(b.room!.phase).toBe('lobby'); await a.connect(n); await until(() => a.room?.seats.length === 2 && a.room.seats.every((x) => x.online));
    a.send({ t: 'ready', v: true }); b.send({ t: 'ready', v: true }); await until(() => b.room?.phase === 'hub' && a.room!.seats.every((x) => x.inWorld)); a.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await until(() => b.room?.phase === 'run' || a.last('refuse')); expect(a.last('refuse')).toBeUndefined(); const again = browser(n.url); again.cookie = b.b.cookie; expect((await again.json('GET', 'api/runs/unseen')).body).toHaveLength(1);
  }, 40_000);
});
