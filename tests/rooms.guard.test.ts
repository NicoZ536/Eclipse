import { describe, expect, it } from 'vitest';
import { depart, party, serve, settle, Wire, type Player, type Server } from './rooms.rig';
import { LIMITS } from '../src/contracts/net';
import type { Transport } from '../src/net/transport';
import { newCharacter } from '../src/meta/profile';
import { seal } from '../src/meta/saving/envelope';
import { offerBoons } from '../src/sim/world/api';
import { pendingDialogs } from '../src/sim/world/dialogs';
import { Clock } from '../server/rooms/clock';
import { heroOf } from '../server/rooms/hero';

// Räume unter böswilligen, fehlerhaften und schlafenden Mitspielern

const open = async (p: Player) => { p.send({ t: 'open', characterId: p.characterId, companion: 'c_healer' }); await settle(); return p; };
const join = async (p: Player, code: string, ready = false) => { p.send({ t: 'join', code, characterId: p.characterId, companion: 'c_guardian' }); await settle(); if (ready) { p.send({ t: 'ready', v: true }); await settle(); } return p; };
const pong = (p: Player) => (p.far as Transport).onControl?.(true);
/** Zeit vergeht, `p` schläft: Nur sein Browser antwortet noch auf das Lebenszeichen des Dienstes. */
const asleep = async (s: Server, p: Player, sec: number) => { p.silent = true; for (let i = 0; i < sec; i += 20) { pong(p); await s.skip(20); } };
const addHero = (s: Server, p: Player, cls: 'arcanist' | 'soulcaller') => { const q = p.profile, c = newCharacter('Neu', cls); q.characters.push(c); return { id: c.id, rev: s.backend.put(p.account.id, p.account.rev, seal(q, 9, 't', 1))! }; };
/** Hält einen Aufruf des Speichers an, bis `go` kommt. */
const hold = (s: Server, name: 'map' | 'openRun') => { const old = (s.backend[name] as any).bind(s.backend); let go = () => {}; const gate = new Promise<void>((ok) => { go = ok; }); (s.backend as any)[name] = async (x: unknown) => { await gate; return old(x); }; return () => go(); };
const gold = (s: Server, slot: number, n: number) => { s.world().lootOf(s.room().seats[slot]!.link!.player.id).resources.gold = n; };

describe('Dienst: Angriffe', () => {
  it('übersteht Nachrichten, deren Felder keine Zahlen und Texte sind', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); a!.send({ t: 'ping', at: { valueOf: 1, toString: 1 } }); a!.wire!.sendReliable(`{"t":"ping","at":${'['.repeat(3900)}${']'.repeat(3900)}}`); expect(a!.all('pong').slice(-2).map((m) => m.at)).toEqual([0, 0]);
    const odd = { valueOf: 1, toString: 1 }; a!.send({ t: 'join', code: odd, characterId: a!.characterId }); a!.send({ t: 'kick', slot: odd }); a!.send({ t: 'hero', characterId: a!.characterId, rev: odd }); await settle(); expect([a!.closed, b!.closed]).toEqual([false, false]); expect(s.errors).toEqual([]);
    s.room().seats[0]!.link!.receive = () => { throw new Error('kaputt'); }; a!.input(); expect(a!.closed).toBe(true); expect(b!.closed).toBe(false); expect(s.errors.length).toBe(1);
  });
  it('lässt je Konto nur wenige Verbindungen zu, die sich nicht melden', async () => {
    const s = serve(), [a] = await party(s, 'guardian'), wires = Array.from({ length: 12 }, () => { const [far, near] = Wire.pair(); s.rooms.accept(far, { id: a!.account.id, name: 'a', session: 'a' }); return near; }); expect(wires.filter((w) => w.open)).toEqual(wires.slice(-2)); expect(a!.closed).toBe(false); await s.run(6); expect(wires.some((w) => w.open)).toBe(false);
  });
  it('trennt bei einer Paketflut, auch vor der Anmeldung, und sperrt das Konto kurz', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); for (let i = 0; i < 1000; i++) a!.input(); expect(a!.closed).toBe(true); expect(a!.refused).toBe('too_fast'); expect(a!.connect().closed).toBe(true); expect(b!.closed).toBe(false); await s.skip(31); expect(a!.connect().closed).toBe(false); await settle(); expect(a!.last('start')).toBeTruthy();
    const c = s.player('arcanist'), [far, near] = Wire.pair(); s.rooms.accept(far, { id: c.account.id, name: 'c', session: 'c' }); for (let i = 0; i < 1000; i++) near.sendFast(new Uint8Array(9)); expect(near.open).toBe(false); for (let i = 0; i < 100; i++) (b!.far as Transport).onControl?.(false); expect(b!.closed).toBe(true);
  });
  it('prüft den Stand nur für den neuesten Charakterwunsch und nicht öfter als nötig', async () => {
    const s = serve(), [a] = await party(s, 'guardian'), p = a!, own = p.characterId, neu = addHero(s, p, 'arcanist'); let n = 0; const load = s.backend.hero.bind(s.backend); s.backend.hero = (...x) => { n++; return load(...x); }; const wish = (id: string) => p.send({ t: 'hero', characterId: id, companion: 'c_healer', rev: neu.rev });
    for (let i = 0; i < 15; i++) { wish(own); wish(neu.id); } await settle(); expect(n).toBe(1); expect(p.room!.seats[0]!.classId).toBe('arcanist'); wish(neu.id); await settle(); expect(n).toBe(1); // schon bekannt
    for (let i = 0; i < 10; i++) { wish(i % 2 ? neu.id : own); await settle(); } expect(n).toBe(5); await s.run(2.5); expect(n).toBeLessThanOrEqual(6); expect(p.room!.seats[0]!.classId).toBe('arcanist'); expect(p.refused).toBeUndefined();
    const q = p.profile; for (let i = 0; i < 2000; i++) q.story.flags[`x${i}`] = 1; q.story.flags['a b<'] = 1; const h = heroOf(q, own, 1); expect(typeof h === 'string' ? 0 : h.setup.story!.length).toBe(400);
  });
});

describe('Dienst: Fehler in einem Raum', () => {
  it('beendet bei beschädigten Laufdaten nur diesen Lauf; es zählt der letzte Zwischenstand', async () => {
    const s = serve(), [a] = await party(s, 'guardian'), w = await depart(s, a!); gold(s, 0, 300); await s.run(31); const [b] = await party(s, 'shade'), other = [...s.rooms.rooms.values()][1]!; w.lootOf = () => { throw new Error('kaputt'); }; w.endRun(true); await s.run(5);
    const [r] = s.backend.unseen(a!.account.id); expect(r!.summary).toMatchObject({ disconnected: true, kept: { gold: 300 } }); expect(s.errors.length).toBeGreaterThan(0); const t = other.world!.world.state.tick; await s.run(1); expect(other.world!.world.state.tick).toBeGreaterThan(t + 50); expect([a!.closed, b!.closed]).toEqual([false, false]); expect(a!.room!.phase).toBe('hub');
  });
  it('löst einen Raum auf, dessen Fristen scheitern, und spielt in den anderen weiter', async () => {
    const s = serve(), [a] = await party(s, 'guardian'); await depart(s, a!); gold(s, 0, 300); const [b] = await party(s, 'shade'), code = a!.room!.code; s.room().care = () => { throw new Error('kaputt'); }; await s.run(1); expect(a!.last('left')!.reason).toBe('stopped'); expect(a!.last('booked')!.receipt.summary.kept.gold).toBe(300); expect([...s.rooms.rooms.keys()]).toEqual([b!.room!.code]); expect(s.rooms.rooms.has(code)).toBe(false); await open(a!); expect(a!.room!.code).not.toBe(code);
  });
  it('taktet nach einem Fehler weiter', () => { const c = new Clock(() => { throw new Error('kaputt'); }, () => {}) as any; c.due = performance.now() - 20; expect(() => c.wake()).toThrow('kaputt'); expect(c.timer).toBeTruthy(); c.stop(); });
});

describe('Raum: Anwesenheit', () => {
  it('hält eine Expedition nicht durch bloße Nachrichten am Leben', async () => { const s = serve(), [a] = await party(s, 'guardian'); await depart(s, a!); a!.input({ mx: 1 }); await s.run(0.5); for (let i = 0; i < 21 && !a!.last('left'); i++) { a!.send({ t: 'gibtsnicht' }); a!.send({ t: 'ready', v: true }); a!.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await s.skip(60); } expect(a!.last('left')!.reason).toBe('timeout'); });
  it('räumt eine untätige Lobby erst, wenn jemand den Platz braucht', async () => { const s = serve({ maxRooms: 1 }), a = await open(s.player('guardian').connect()), b = s.player('shade').connect(); await open(b); expect(b.refused).toBe('server_full'); await s.skip(620); expect(a.last('left')).toBeUndefined(); await open(b); expect(b.room!.you).toBe(0); expect(a.last('left')!.reason).toBe('timeout'); });
  it('sagt einem Verstummten, dass sein Platz vergeben ist, und lässt ihn wieder hinein', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); await asleep(s, b!, LIMITS.rejoinHub + 20); expect(a!.room!.seats.length).toBe(1); expect(b!.closed).toBe(false); expect(b!.last('left')).toMatchObject({ reason: 'timeout' }); b!.silent = false; await join(b!, a!.room!.code); expect(a!.room!.seats.map((x) => x.online)).toEqual([true, true]);
  });
  it('hält in der Lobby niemanden für fort, dessen Browser noch antwortet', async () => {
    const s = serve(), a = await open(s.player('guardian').connect()), b = await join(s.player('shade').connect(), a.room!.code), c = await join(s.player('arcanist').connect(), a.room!.code); c.silent = true; await asleep(s, b, 40); expect(a.room!.seats.map((x) => x.online)).toEqual([true, true, true]); await asleep(s, b, 280); expect(b.closed).toBe(false); expect(a.room!.seats.map((x) => [x.classId, x.online])).toEqual([['guardian', true], ['shade', true]]); expect(c.closed).toBe(true);
    b.silent = false; b.send({ t: 'ready', v: true }); a.send({ t: 'hub' }); await settle(); await s.run(0.5); await asleep(s, b, 10); expect(a.room!.seats[1]!.online).toBe(false); expect(b.closed).toBe(false); // in einer Welt zählt, wer spielt
  });
  it('wartet nicht ewig auf jemanden, der die Expedition nie betritt', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), send = b!.send.bind(b!); b!.send = (m: any) => { if (m.t !== 'entered') send(m); }; await depart(s, a!); gold(s, 1, 300); await s.skip(250); expect(a!.room!.seats.length).toBe(2); await s.skip(40); expect(a!.room!.seats.length).toBe(1); expect(b!.last('booked')!.receipt.summary.disconnected).toBe(true);
  });
  it('gibt einem neuen Fenster mitten im Lauf Zeit zum Betreten', async () => { const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); await depart(s, a!); for (let i = 0; i < 7; i++) { a!.input({ mx: 1 }); b!.input({ mx: 1 }); await s.run(0.2); await s.skip(60); } b!.send = ((send) => (m: any) => { if (m.t !== 'entered') send(m); })(b!.send.bind(b!)); b!.connect(); await settle(); await s.skip(30); expect(a!.room!.seats[1]).toMatchObject({ online: true, inWorld: false }); });
  it('beginnt die Frist eines Fehlenden nicht neu, wenn der Letzte kurz weg ist', async () => { const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); b!.wire!.close(); for (let i = 0; i < 3; i++) { await s.skip(45); a!.wire!.close(); await s.skip(5); a!.connect(); await settle(); } expect(a!.room!.seats.length).toBe(1); });
});

describe('Raum: Aufbruch und Ende', () => {
  it('hält das Tor nicht zu, weil ein Getrennter noch wählen müsste', async () => { const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), w = await depart(s, a!); offerBoons(w, s.room().seats[1]!.link!.player.id); await s.run(0.2); expect(pendingDialogs(w)).toBe(true); b!.wire!.close(); await s.run(0.2); expect(pendingDialogs(w)).toBe(false); b!.connect(); await s.run(0.2); expect(pendingDialogs(w)).toBe(true); });
  it('lässt im Augenblick des Aufbruchs keinen anderen Charakter mehr zu', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), neu = addHero(s, b!, 'arcanist'), go = hold(s, 'openRun'); a!.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await settle(); b!.send({ t: 'hero', characterId: neu.id, companion: 'c_healer', rev: neu.rev }); await settle(); expect(b!.refused).toBe('in_run'); go(); await settle(); expect(s.world().players.map((p) => p.defId)).toEqual(['guardian', 'shade']); expect([...s.backend.runs.values()][0]!.entries.get(b!.account.id)!.characterId).toBe(b!.characterId);
  });
  it('gibt die Leitung im Lauf an jemanden, der mitspielt', async () => { const s = serve(), [a] = await party(s, 'guardian'), b = await join(s.player('shade').connect(), a!.room!.code), c = await join(s.player('arcanist').connect(), a!.room!.code, true); await depart(s, a!); a!.send({ t: 'leave' }); await settle(); expect(b.room!.leader).toBe(2); expect(c.room!.leader).toBe(2); });
  it('verbucht einen beendeten Lauf auch, wenn gerade niemand verbunden ist', async () => { const s = serve(), [a] = await party(s, 'guardian'), w = await depart(s, a!); gold(s, 0, 300); w.endRun(true); await s.run(0.2); a!.wire!.close(); await s.skip(15); const [r] = s.backend.unseen(a!.account.id); expect(r!.summary.victory).toBe(true); a!.connect(); await settle(); expect(a!.last('booked')!.receipt.runId).toBe(r!.runId); expect(a!.room!.phase).toBe('hub'); });
  it('zählt beim Erneuern auch Aufbrüche, die gerade entstehen', async () => {
    for (const at of ['map', 'openRun'] as const) {
      const s = serve(), [a] = await party(s, 'guardian'), go = hold(s, at); a!.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await settle(); let done = false; void s.rooms.drain().then(() => { done = true; }); await settle(); expect(done).toBe(false); go(); await settle(); await s.run(0.5);
      if (at === 'map') { expect(done).toBe(true); expect(a!.room!.phase).toBe('hub'); expect(s.backend.runs.size).toBe(0); expect(a!.all('notice').some((n) => n.text.includes('startet gleich neu'))).toBe(true); } else { expect(done).toBe(false); expect(a!.room!.phase).toBe('run'); s.world().endRun(false); await s.run(4); expect(done).toBe(true); }
    }
  });
});
