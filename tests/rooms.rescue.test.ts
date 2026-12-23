import { describe, expect, it, vi } from 'vitest';
import { depart, party, serve, settle, type Player, type Server } from './rooms.rig';
import { LIMITS } from '../src/contracts/net';
import { FORSAKEN } from '../src/sim/combat/downed';
import { navOf } from '../src/sim/ai/nav';

// Räume, denen jemand oder etwas ausfällt: Leitung, Aufbau, Platz, der ganze Dienst

const open = async (p: Player) => { p.send({ t: 'open', characterId: p.characterId, companion: 'c_healer' }); await settle(); return p; };
const join = async (p: Player, code: string, ready = false) => { p.send({ t: 'join', code, characterId: p.characterId, companion: 'c_guardian' }); await settle(); if (ready) { p.send({ t: 'ready', v: true }); await settle(); } return p; };
const go = (p: Player) => p.send({ t: 'start', region: 'woods', difficulty: 'wanderer' });
/** Hält einen Aufruf an, bis er freigegeben wird; mit `false` scheitert er. */
const hold = (s: Server, name: 'map' | 'openRun') => { const old = (s.backend[name] as any).bind(s.backend); let end = (_ok: boolean) => {}; const gate = new Promise<boolean>((ok) => { end = ok; }); (s.backend as any)[name] = async (x: unknown) => { const ok = await gate; (s.backend as any)[name] = old; if (!ok) throw new Error('gescheitert'); return old(x); }; return (ok = true) => end(ok); };
const from = (p: Player, ip: string) => { p.from = ip; return p; };

describe('Ausfall der Leitung', () => {
  it('geht nach kurzer Zeit an einen Anwesenden, der Platz bleibt frei', async () => {
    const s = serve(), [a, b, c] = await party(s, 'guardian', 'shade', 'arcanist'); a!.wire!.close(); await s.run(LIMITS.leaderAway - 2); expect(b!.room!.leader).toBe(0); await s.run(3); expect(b!.room!.leader).toBe(1); expect(b!.room!.seats.map((x) => x.online)).toEqual([false, true, true]);
    go(b!); await settle(); expect(c!.room!.phase).toBe('run'); a!.connect(); await settle(); expect(a!.room!.leader).toBe(1); expect(a!.last('start')).toBeTruthy(); expect(s.errors).toEqual([]);
  });
  it('bleibt in der Lobby bei dem, der gerade den Link verschickt; aufgehalten wird niemand', async () => {
    const s = serve(), a = await open(s.player('guardian').connect()), code = a.room!.code; a.wire!.close(); await s.skip(300); const b = await join(s.player('shade').connect(), code, true); await s.run(60); expect(b.room).toMatchObject({ phase: 'lobby', leader: 0 }); a.connect(); await settle(); expect(a.room!.leader).toBe(0);
    a.wire!.close(); const c = await join(s.player('arcanist').connect(), code, true); await s.run(1); expect(c.room!.phase).toBe('hub'); await s.run(LIMITS.leaderAway + 1); expect(b.room!.leader).toBe(1);
  });
  it('geht im Lauf nur an jemanden, der mitspielt: Wartende brechen niemandem die Expedition ab', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); await depart(s, a!); const c = await join(s.player('arcanist').connect(), a!.room!.code, true); a!.wire!.close(); b!.wire!.close(); await s.run(LIMITS.leaderAway + 5); expect(c.room!.leader).toBe(0); c.send({ t: 'abandon' }); await settle(); expect(c.refused).toBe('not_leader');
    b!.connect(); await s.run(1); expect(c.room!.leader).toBe(1); b!.send({ t: 'abandon' }); await s.run(5); expect(c.room!.phase).toBe('hub');
  });
  it('lässt Wartende nicht drei Minuten sitzen, wenn unterwegs nur noch Getrennte stehen', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); await depart(s, a!); const code = a!.room!.code; a!.wire!.close(); b!.wire!.close(); await s.run(LIMITS.rejoinWaited + 15); expect(s.room().phase, 'ohne Wartende gilt die volle Frist').toBe('run');
    const c = await join(s.player('arcanist').connect(), code, true); await s.run(LIMITS.rejoinWaited - 5); expect(c.room!.phase, 'die Frist zählt erst ab dem Warten').toBe('run'); b!.connect(); await s.run(10); expect(c.room!.seats.length, 'einer kam zurück').toBe(3); b!.wire!.close(); await s.run(LIMITS.rejoinWaited - 5); expect(c.room!.phase, 'zählt neu').toBe('run');
    await s.run(10); expect(c.room).toMatchObject({ phase: 'hub', leader: 2 }); expect(c.room!.seats.length).toBe(1); for (const p of [a!, b!]) expect(s.backend.unseen(p.account.id)[0]!.summary.disconnected).toBe(true); expect(s.errors).toEqual([]);
  });
  it('lässt niemanden drei Minuten am Boden warten, wenn nur noch ein Getrennter steht', async () => {
    const s = serve(), [a, b, c] = await party(s, 'guardian', 'shade', 'arcanist'), w = await depart(s, a!); c!.wire!.close(); await s.run(0.2); for (const h of w.players.slice(0, 2)) { h.dead = true; h.hp = 0; } await s.run(FORSAKEN - 2); expect(b!.room!.phase).toBe('run'); await s.run(8); expect(b!.room!.phase).toBe('hub'); expect(b!.last('booked')!.receipt.summary.victory).toBe(false);
  });
});

describe('Gewiesene', () => {
  it('kommen mit demselben Link nicht wieder herein, auch nicht nach einem Neustart; anderswo sind sie frei', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), code = a!.room!.code; a!.send({ t: 'kick', slot: 1 }); await settle(); expect(b!.last('left')!.reason).toBe('removed'); await join(b!, code); expect(b!.last('refuse')).toMatchObject({ code: 'barred', message: expect.stringContaining('aus diesem Raum entfernt') }); expect(a!.room!.seats).toHaveLength(1);
    const kept = structuredClone(s.rooms.dump()), n = serve({}, s.backend); await n.rooms.restore(kept); expect(n.rooms.rooms.get(code)!.barred.has(b!.account.id)).toBe(true); expect(n.rooms.dump()[0]!.barred).toEqual([b!.account.id]); await open(b!); expect(b!.room!.code).not.toBe(code);
  });
});

describe('Gescheiterter Aufbruch', () => {
  it.each(['Karte', 'Eintrag', 'Erneuerung'])('nimmt auf, wer sich währenddessen bereit gemeldet hat (%s)', async (why) => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), c = await join(s.player('arcanist').connect(), a!.room!.code), end = hold(s, why === 'Eintrag' ? 'openRun' : 'map'); go(a!); await settle(); c.send({ t: 'ready', v: true }); await settle(); expect(c.last('start')).toBeUndefined();
    c.wire!.close(); c.connect(); await settle(); expect(c.last('start')).toBeUndefined(); // auch eine kurze Trennung ändert daran nichts
    if (why === 'Erneuerung') void s.rooms.drain(); end(why === 'Erneuerung'); await settle(); await s.run(0.5); expect(a!.room!.phase).toBe('hub'); expect(c.last('start')).toBeTruthy(); expect(s.world().players).toHaveLength(3); expect(b!.room!.seats.every((x) => x.inWorld)).toBe(true); expect(s.backend.runs.size).toBe(0);
  });
  it('nimmt sie auch auf, wenn der Umbau der Zuflucht scheitert', async () => {
    const s = serve(), [a] = await party(s, 'guardian'), c = await join(s.player('arcanist').connect(), a!.room!.code), end = hold(s, 'map'); void (s.room() as any).toHub(true); await settle(); c.send({ t: 'ready', v: true }); await settle(); expect(c.last('start')).toBeUndefined(); end(false); await settle(); expect(c.last('start')).toBeTruthy(); expect(c.room!.phase).toBe('hub');
  });
  it('lässt keinen offenen Eintrag bei einem, der im letzten Augenblick geht', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), end = hold(s, 'openRun'); go(a!); await settle(); b!.send({ t: 'leave' }); await settle(); end(); await settle(); await s.run(0.3); expect(a!.room!.phase).toBe('run'); expect([...s.backend.runs.values()].map((r) => [...r.entries.keys()])).toEqual([[a!.account.id]]); expect(s.world().players).toHaveLength(1);
  });
});

describe('Knapper Platz', () => {
  it('gibt den letzten Raum bei gleichzeitigen Wünschen nur einmal her', async () => { const s = serve({ maxRooms: 1 }), a = s.player('guardian').connect(), b = s.player('shade').connect(); for (const p of [a, b]) p.send({ t: 'open', characterId: p.characterId, companion: 'c_healer' }); await settle(); expect(s.rooms.rooms.size).toBe(1); expect([a.refused, b.refused]).toEqual([undefined, 'server_full']); });
  it('eine verwaiste Expedition weicht nicht, bevor ihre Frist um ist', async () => {
    const s = serve({ maxRooms: 1 }), [a] = await party(s, 'guardian'); await depart(s, a!); a!.wire!.close(); await s.skip(LIMITS.rejoinHub + 20); const b = await open(s.player('shade').connect()); expect(b.refused).toBe('server_full'); a!.connect(); await settle(); expect(a!.room!.phase).toBe('run'); a!.wire!.close(); await s.skip(LIMITS.rejoinRun + 10); await open(b); expect(b.room).toBeTruthy();
  });
  it('auch eine vergessene Zuflucht weicht, wenn jemand den Platz braucht; Eingaben halten sie', async () => {
    const s = serve({ maxRooms: 1 }), [a] = await party(s, 'guardian'), b = s.player('shade').connect(); for (let i = 0; i < 3; i++) { await s.skip(290); a!.input({ mx: 1 }); await s.run(0.3); } await open(b); expect(b.refused).toBe('server_full'); await s.skip(620); expect(a!.last('left')).toBeUndefined(); await open(b); expect(b.room!.you).toBe(0); expect(a!.last('left')!.reason).toBe('timeout');
  });
  it('ein Anschluss belegt nicht alle Räume; den eigenen darf er tauschen', async () => {
    const s = serve({ maxRooms: 4, perAddress: 2 }), l = (['guardian', 'shade', 'arcanist'] as const).map((c) => from(s.player(c), '10.0.0.1').connect()); for (const p of l) await open(p); expect(l.map((p) => p.refused)).toEqual([undefined, undefined, 'server_full']); expect(l[2]!.last('refuse')!.message).toContain('Internetverbindung'); expect(s.rooms.rooms.size).toBe(2);
    const old = l[0]!.room!.code; await open(l[0]!); expect(l[0]!.room!.code).not.toBe(old); expect(s.rooms.rooms.size).toBe(2); await join(l[2]!, l[0]!.room!.code); expect(l[2]!.room!.seats).toHaveLength(2); const other = await open(from(s.player('soulcaller'), '10.0.0.2').connect()); expect(other.room).toBeTruthy();
    const t = serve({ maxRooms: 2, perAddress: 2 }), [x, y] = [from(t.player('guardian'), 'a').connect(), from(t.player('shade'), 'a').connect()]; await open(x!); await open(y!); expect(y!.refused).toBe('server_full'); // einer bleibt für andere
  });
  it('vergibt weder Klasse noch fünften Platz, gleich auf welchem Weg jemand kommt', async () => {
    const s = serve(), [a] = await party(s, 'guardian', 'shade', 'arcanist'), r = s.room(), conn = (p: Player) => ({ account: { id: p.account.id, name: 'x', session: 'x' }, t: p.far!, room: null, send() {}, refuse() {} }), hero = async (p: Player) => (await s.backend.hero(p.account.id, p.characterId)) as never, twin = s.player('shade', 'zwei').connect(), last = s.player('soulcaller').connect(), more = s.player('soulcaller', 'zwei').connect();
    expect(r.seat(conn(twin), await hero(twin), 'c_healer')).toBe('class_taken'); expect(r.seat(conn(last), await hero(last), 'c_healer')).toBeNull(); expect(r.seat(conn(more), await hero(more), 'c_healer')).toBe('room_full'); expect(a!.room!.seats).toHaveLength(4);
  });
});

describe('Dienst: Vorsorge', () => {
  it('rechnet das Wegenetz nicht im Hauptfaden: Der erste Schritt nimmt das mitgelieferte', async () => {
    const s = serve(), old = s.backend.map.bind(s.backend), given: any[] = []; s.backend.map = async (x) => { const m = await old(x); given.push(m); return m; }; const [a] = await party(s, 'guardian'); await depart(s, a!); expect(given).toHaveLength(2); expect(navOf(s.world()).ground).toBe(given[1].nav);
  });
  it('legt Räume laufend ab, damit ein Absturz sie nicht verliert', async () => {
    const save = vi.fn(async () => {}), s = serve({ save }), [a] = await party(s, 'guardian', 'shade'), last = () => (save.mock.calls as any[]).at(-1)![0]; await s.run(3); expect(last()).toEqual(s.rooms.dump()); expect(last()[0].seats).toHaveLength(2); const n = save.mock.calls.length; await s.run(5); expect(save).toHaveBeenCalledTimes(n); await s.skip(610); expect(save.mock.calls.length).toBe(n + 1);
    const b = serve({}, s.backend); await b.rooms.restore(structuredClone(last())); expect([...b.rooms.rooms.keys()]).toEqual([a!.room!.code]); a!.send({ t: 'kick', slot: 1 }); await settle(); a!.send({ t: 'leave' }); await settle(); await s.skip(10); expect(last()).toEqual([]);
  });
  it('versucht es nach einem Fehler beim Ablegen erneut', async () => { let n = 0; const s = serve({ save: async () => { if (++n < 3) throw new Error('voll'); } }); await open(s.player('guardian').connect()); await s.skip(30); expect(n).toBe(3); expect(s.errors).toHaveLength(2); });
});
