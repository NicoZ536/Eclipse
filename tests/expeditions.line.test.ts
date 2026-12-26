/** Leitung und Mission zusammen, mit gestellter Uhr: Grenzen, Überlast, Stille, Rückstau, Erneuerung, Datenrate. */
import { describe, expect, it } from 'vitest';
import { LIMITS, type RoomServerMsg } from '../src/contracts/net';
import type { ClassId } from '../src/contracts/ids';
import { Writer, encodeInputs } from '../src/net/protocol';
import { emptyInput } from '../src/sim/World';
import { navOf } from '../src/sim/ai/nav';
import type { RoomsOptions } from '../server/rooms/Rooms';
import type { Mission } from '../server/rooms/Expedition';
import { MissionList } from '../server/rooms/Expeditions';
import { Clock } from '../server/rooms/clock';
import { settle, world, type P } from './social.rig';

const writer = new Writer(), session = (p: P) => (p.last('start') as Extract<RoomServerMsg, { t: 'start' }>).session, input = (p: P, seq: number, i = {}) => p.wire!.sendFast(encodeInputs(writer, session(p), 0, [{ ...emptyInput(), seq, ...i }]));
/** Gruppe, die durch die echte Leitung in eine echte Mission aufgebrochen ist */
async function setup(classes: ClassId[], o: Partial<RoomsOptions> = {}) {
  let list!: MissionList; const w = world(o, { missions: (env) => (list = new MissionList(env)) }), l: P[] = []; for (const [k, c] of classes.entries()) l.push(await w.visitor('ABCD'[k]!, c)); for (const p of l.slice(1)) { await l[0]!.bring(p); }
  const enter = (p: P) => { const f = p.wire!.onReliable!; let snaps = 0; p.wire!.onReliable = (x) => { f(x); const m = JSON.parse(x); if (m.t === 'start') queueMicrotask(() => p.send({ t: 'entered', session: m.session })); }; p.wire!.onFast = () => { snaps++; }; return () => { const n = snaps; snaps = 0; return n; }; };
  const snaps = l.map(enter); let frame = 0;
  const run = async (sec: number, each?: () => void) => { for (let i = 0; i < Math.round(sec * 60); i++) { w.clock.t += 1000 / 60; w.rooms.step(); each?.(); if (++frame % 60 === 0) for (const p of l) if (!p.silent && p.wire?.open) p.send({ t: 'ping', at: 1, seen: list.of(String(p.num))?.world.state.tick }); if (frame % 15 === 0) { w.rooms.care(); await settle(); } } await settle(); };
  const depart = async () => { await l[0]!.say({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); for (const p of l.slice(1)) await p.say({ t: 'embark.answer', yes: true }); await settle(); const m = [...list.list][0] as Mission, q = m.world.world; q.mem.spawned = Object.fromEntries(q.map.rooms.map((r) => [r.id, true])); await run(0.3); return q; };
  return { w, l, list, snaps, run, depart, enter, m: () => [...list.list][0]! };
}

describe('Leitung und Mission', () => {
  it('führt vom Portal in die Welt und zurück; jeder bekommt genau ein „start“', async () => {
    const s = await setup(['guardian', 'guardian']), q = await s.depart(), [a, b] = s.l as [P, P]; expect([a.all('start').length, b.all('start').length]).toEqual([1, 1]); expect(q.players.map((p) => [p.defId, p.tint ?? 0, !!p.mem.absent])).toEqual([['guardian', 0, false], ['guardian', 1, false]]); expect(a.party!.members.every((m) => m.inRun)).toBe(true); expect(a.party!.run).toMatchObject({ solo: false, door: 'open' });
    q.endRun(true); await s.run(3.6); expect([a.all('booked').length, b.all('booked').length]).toEqual([1, 1]); expect(a.party!.run).toBeNull(); expect(a.party!.members.length).toBe(2); expect(s.w.errors).toEqual([]);
  });
  it('sagt dem Wartenden genau einmal, dass er nicht mehr hineinkommt', async () => {
    const s = await setup(['guardian', 'shade', 'arcanist']), [a, b, c] = s.l as [P, P, P]; await a.say({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); await b.say({ t: 'embark.answer', yes: true }); await c.say({ t: 'embark.answer', yes: false }); await s.run(0.3); const q = s.m().world.world; q.mem.spawned = Object.fromEntries(q.map.rooms.map((r) => [r.id, true])); const e = q.spawnEnemy('lost', q.players[0]!.x + 9, q.players[0]!.z)!; e.stats.maxHp = e.hp = 1e9; for (const p of q.players) p.stats.maxHp = p.hp = 1e9;
    await c.say({ t: 'join', v: true }); await s.run(0.5); expect(c.party!.members[2]!.joining).toBe(true); q.state.run.bossDown = true; e.dead = true; await s.run(0.6); expect(c.party!.members[2]!.joining).toBe(false); q.endRun(true); await s.run(4); expect(c.all('notice').filter((n) => /zu Ende/.test(n.text)).map((n) => n.text)).toEqual(['Der Boss ist gefallen. Diese Mission ist gleich zu Ende.']); expect(s.w.errors).toEqual([]);
  });
  it('gibt wer wartet immer den neuesten Stand mit: Klasse gewechselt heißt andere Figur und Farbe', async () => {
    const s = await setup(['guardian', 'guardian', 'shade']), [a, b, c] = s.l as [P, P, P]; await a.say({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); await b.say({ t: 'embark.answer', yes: true }); await c.say({ t: 'embark.answer', yes: false }); const m = s.m(), q = m.world.world; await s.run(0.3); const e = q.spawnEnemy('lost', q.players[0]!.x + 9, q.players[0]!.z)!; e.stats.maxHp = e.hp = 1e9; for (const p of q.players) p.stats.maxHp = p.hp = 1e9; await c.say({ t: 'join', v: true }); await s.run(0.5); expect(c.party!.members.find((x) => x.id === c.id)!.joining).toBe(true);
    const prof = (await s.w.helper.profile(c.num)).profile, { newCharacter } = await import('../src/meta/profile'), { envelope } = await import('./server.kit'), n = newCharacter('Neu', 'guardian'); prof.characters.push(n); const { rev } = await s.w.helper.savePut(c.num, 1, 'client', new TextEncoder().encode(envelope(prof)), 'Test'); await c.say({ t: 'hero', characterId: n.id, companion: 'c_healer', rev }); await s.run(0.3); e.dead = true; await s.run(1); expect(q.players.map((p) => [p.defId, p.tint ?? 0])).toEqual([['guardian', 0], ['guardian', 1], ['guardian', 2]]); expect(c.party!.members.every((x) => x.inRun && !x.joining)).toBe(true); expect(s.w.errors).toEqual([]);
  });
  it('erkennt Verstummte und lässt sie auf derselben Leitung zurück', async () => {
    const s = await setup(['guardian', 'shade']), q = await s.depart(), b = s.l[1]!; b.silent = true; await s.run(LIMITS.silence + 1); expect(q.players[1]!.mem.absent).toBe(true); expect(b.closed).toBe(false); b.silent = false; await s.run(1.5); expect(q.players[1]!.mem.absent).toBe(false); expect(b.all('start').length).toBe(2);
  });
  it('trennt, wer nichts mehr abnimmt; der Platz bleibt, und die Rückkehr führt hinein', async () => { const s = await setup(['guardian', 'shade']), q = await s.depart(), b = s.l[1]!; b.far!.backlog = 100_000; await s.run(5); expect(b.closed).toBe(false); await s.run(6); expect(b.closed).toBe(true); expect(s.m().members.length).toBe(2); const c = b.connect(); s.enter(b); await c; expect(b.last('welcome')!.seated).toBe(true); await s.run(0.5); expect(b.last('start')).toBeTruthy(); expect(q.players.length).toBe(2); });
  it('hält Eingaben in Grenzen und trennt bei einem Fehler nur den Absender', async () => {
    const s = await setup(['guardian', 'shade']); await s.depart(); const [a, b] = s.l as [P, P], l = s.m().seatOf(String(a.num))!.link; let n = 0; const take = l.receive.bind(l); l.receive = (x) => { n++; take(x); }; for (let i = 0; i < 400; i++) input(a, i + 1); expect(n).toBeLessThanOrEqual(LIMITS.inputRate * 2); expect(a.closed).toBe(false); await s.run(1); l.receive = () => { throw new Error('kaputt'); }; input(a, 500); expect(a.closed).toBe(true); expect(b.closed).toBe(false); expect(s.w.errors.length).toBe(1);
  });
  it('sendet unter Last seltener und nimmt niemandem die laufende Mission', async () => {
    const s = await setup(['guardian', 'shade']); await s.depart(); const rate = async () => { s.snaps[0]!(); await s.run(1); return s.snaps[0]!(); }; s.w.load.value = 0.5; await s.run(0.5); expect(await rate()).toBe(20); s.w.load.value = 0.9; await s.run(1); expect(await rate()).toBe(10); s.w.load.value = 0.5; await s.run(0.3); expect(await rate()).toBe(20);
  });
  it('wartet mit der Erneuerung auf laufende Missionen, auch auf eine, die gerade entsteht', async () => {
    const s = await setup(['guardian', 'shade']), q = await s.depart(), [a] = s.l as [P]; let done = false; void s.w.rooms.drain().then(() => { done = true; }); await s.run(0.5); expect(done).toBe(false); expect(a.last('draining')).toEqual({ t: 'draining', v: true }); q.endRun(false); await s.run(3.6); expect(done).toBe(true); expect(s.list.count).toBe(0);
    const t = await setup(['guardian', 'shade']), be = (t.w.rooms as unknown as { backend: { map(x: unknown): Promise<unknown> } }).backend, map = be.map.bind(be); let go = () => {}; const gate = new Promise<void>((ok) => { go = ok; }); be.map = async (x) => { await gate; return map(x); }; await t.l[0]!.say({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); await t.l[1]!.say({ t: 'embark.answer', yes: true }); done = false; void t.w.rooms.drain().then(() => { done = true; }); await t.run(0.5); expect(done).toBe(false); go(); await t.run(0.5); expect(done).toBe(true); expect(t.l[0]!.last('sorry')).toBeTruthy(); expect(t.list.count).toBe(0);
  });
  it('rechnet das Wegenetz nicht im Hauptfaden: Der erste Schritt nimmt das mitgelieferte', async () => { const s = await setup(['guardian', 'shade']), be = (s.w.rooms as unknown as { backend: { map(x: unknown): Promise<{ nav?: unknown }> } }).backend, map = be.map.bind(be); let given: { nav?: unknown } | null = null; be.map = async (x) => (given = await map(x)); const q = await s.depart(); expect(given!.nav).toBeTruthy(); expect(navOf(q).ground).toBe(given!.nav); });
  it('misst die Datenrate für vier Spieler im Dauerkampf', async () => {
    const s = await setup(['guardian', 'shade', 'arcanist', 'soulcaller']), q = await s.depart(); let n = 0; for (let i = 0; i < 18; i++) { const h = q.players[i % 4]!, e = q.spawnEnemy('lost', h.x + 2 + (i % 3), h.z + (i % 5) - 2)!; e.hp = e.stats.maxHp = 1e6; } const keep = () => { n++; for (const h of q.players) h.hp = h.stats.maxHp; if (n % 2) s.l.forEach((p, k) => input(p, n, { mx: Math.sin(n / 42 + k), buttons: 1, aimX: q.players[k]!.x + 2, aimZ: q.players[k]!.z })); };
    await s.run(1, keep); const from = s.l.map((p) => p.far!.bytes); await s.run(5, keep); const rate = s.l.map((p, i) => (p.far!.bytes - from[i]!) / 5 / 1024); console.info(`Vier Spieler, 18 Gegner: ${rate.map((r) => r.toFixed(1)).join(' / ')} kB/s je Spieler`); for (const r of rate) { expect(r).toBeGreaterThan(5); expect(r).toBeLessThan(60); }
  });
});

describe('Takt', () => {
  it('läuft nach einem Fehler weiter', () => { const c = new Clock(() => { throw new Error('kaputt'); }, () => {}) as any; c.due = performance.now() - 20; expect(() => c.wake()).toThrow('kaputt'); expect(c.timer).toBeTruthy(); c.stop(); });
  it('holt kurze Verzögerungen nach und lässt lange verfallen', async () => {
    let n = 0, sleepy = false; const c = new Clock(() => { n++; if (sleepy) { sleepy = false; const t = performance.now(); while (performance.now() - t < 400); } return true; }, () => {}); c.start(); await new Promise((ok) => setTimeout(ok, 500)); expect(n).toBeGreaterThan(15); expect(n).toBeLessThan(34); sleepy = true; const before = n; await new Promise((ok) => setTimeout(ok, 520)); c.stop(); expect(c.dropped).toBeGreaterThan(200); expect(n - before).toBeLessThan(20); expect(c.load).toBeGreaterThan(0);
  });
});
