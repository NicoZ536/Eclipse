import { describe, expect, it, vi } from 'vitest';
import { SOCIAL } from '../src/contracts/social';
import { settle, world, type P, type World } from './social.rig';

const crowd = async (w: World, n: number, cls: 'guardian' | 'shade' = 'guardian', tag = 'p') => { const l: P[] = []; for (let i = 0; i < n; i++) l.push(await w.visitor(`${tag}${i}`, cls)); return l; };
const inst = (p: P) => p.last('hub')!.instance, seen = (p: P) => p.last('hub')!.visitors.map((v) => v.name).sort();

describe('Zuflucht: Instanzen', () => {
  it('hat immer eine, öffnet für den 17. eine zweite und schließt sie, sobald sie leer ist', async () => {
    const w = world(); expect(w.hubs.list.map((h) => h.no)).toEqual([1]); const l = await crowd(w, 16); expect(w.hubs.list.length).toBe(1); expect(l[15]!.last('hub')!.visitors.length).toBe(15); const a = await w.visitor('siebzehn'), b = await w.visitor('achtzehn'); expect([inst(a), inst(b)]).toEqual([2, 2]); expect(seen(b)).toEqual(['siebzehn']); expect(l[0]!.all('hub.in').length).toBe(15);
    await a.menu(); expect(w.hubs.list.length).toBe(2); expect(b.last('hub.out')!.n).toBe(b.last('hub')!.visitors[0]!.n); await b.menu(); expect(w.hubs.list.map((h) => h.no)).toEqual([1]); for (const p of l) await p.menu(); expect(w.hubs.list.map((h) => h.no)).toEqual([1]); expect(w.hubs.players).toBe(0); expect(w.errors).toEqual([]);
  });
  it('füllt die vollste zuerst, zieht aber Freunde vor', async () => {
    const w = world(), l = await crowd(w, 16), z = await w.visitor('zwei'), f = await w.account('Fina'); await l[0]!.menu(); await l[1]!.menu(); expect(inst(await w.visitor('neu'))).toBe(1); await f.connect(); await f.befriend(z); await f.hub(); expect(inst(f)).toBe(2); expect(f.last('hub')!.visitors[0]).toMatchObject({ name: 'zwei', friend: true });
  });
  it('bringt die Gruppe still zusammen, wenn dort Platz ist, und lässt sie sonst stehen', async () => {
    const w = world(), l = await crowd(w, 16), z = await w.visitor('zwei'); await l[0]!.befriend(z); await l[0]!.bring(z); expect(inst(z)).toBe(2); await l[1]!.menu(); await l[0]!.say({ t: 'party.leave' }); await l[0]!.say({ t: 'invite', id: z.id }); expect(l[0]!.sorry).toBe('too_fast'); await w.run(16); await l[0]!.bring(z); expect(inst(z)).toBe(1); expect(w.hubs.list.length).toBe(1); expect(z.last('hub')!.visitors.find((v) => v.name === 'p0')!.inParty).toBe(true);
  });
  it('behält den Platz 15 s nach einer Trennung', async () => {
    const w = world(), [a, b] = await crowd(w, 2) as [P, P]; a.send({ t: 'move', x: 50, z: 52, f: 1 }); await b.drop(); await w.run(10); expect(a.all('hub.out')).toEqual([]); await b.connect(); await b.hub(); expect(b.last('hub')!.visitors[0]).toMatchObject({ x: 50, z: 52 }); expect(a.all('hub.out')).toEqual([]); await b.drop(); await w.run(SOCIAL.hubGrace + 1); expect(a.all('hub.out').length).toBe(1); expect(w.hubs.players).toBe(1);
  });
  it('zeigt niemanden ohne gesicherten Wanderer', async () => { const w = world(), a = await w.visitor('A'), b = await w.player('B'); await b.say({ t: 'presence', where: 'hub', characterId: 'erfunden', companion: 'c_healer' }); expect(b.last('refuse')!.code).toBe('no_character'); expect(b.last('hub')).toBeUndefined(); expect(a.all('hub.in')).toEqual([]); });
});
describe('Zuflucht: Farbsätze', () => {
  it('gibt gleichen Klassen verschiedene, ab dem fünften wieder von vorn', async () => { const w = world(), l = await crowd(w, 6); expect(l.map((p) => p.last('hub')!.tint)).toEqual([0, 1, 2, 3, 0, 1]); expect((await w.visitor('S', 'shade')).last('hub')!.tint).toBe(0); });
  it('zieht den Satz der Gruppe vor und meldet ihn allen', async () => { const w = world(), [a, b, c] = await crowd(w, 3) as [P, P, P]; expect(c.last('hub')!.tint).toBe(2); await a.bring(c); expect(a.party!.members.map((m) => m.tint)).toEqual([0, 1]); expect(c.last('hub')!.tint).toBe(1); expect(b.last('hub.in')!.visitor).toMatchObject({ name: 'p2', tint: 1 }); });
  it('rechnet nach einem Klassenwechsel neu', async () => { const w = world(), [a, b] = await crowd(w, 2) as [P, P], s = w.rooms.society; expect(b.last('hub')!.tint).toBe(1); const h = structuredClone(b.person!.hero!); h.setup.classId = 'shade'; (s as unknown as { wear(p: unknown, h: unknown, c: string): void }).wear(b.person, h, 'c_healer'); await settle(); expect(b.last('hub')!.tint).toBe(0); expect(a.last('hub.in')!.visitor.hero.classId).toBe('shade'); });
});
describe('Zuflucht: Bewegung', () => {
  const at = (p: P) => [p.person!.spot!.x, p.person!.spot!.z];
  it('nimmt plausible Orte an und verwirft den Rest', async () => {
    const w = world(), a = await w.visitor('A'), go = (x: unknown, z: unknown, f: unknown = 0) => { a.send({ t: 'move', x, z, f }); return at(a); }; expect(go(50, 50)).toEqual([50, 50]); // die erste zählt immer: Wo er steht, weiß nur sein Browser
    expect(go(55, 50)).toEqual([55, 50]); expect(go(70, 50)).toEqual([55, 50]); w.clock.t += 1000; expect(go(70, 50)).toEqual([70, 50]); for (const [x, z] of [[-1, 5], [5, 97], [NaN, 1], ['70', 50], [null, 50], [{}, 50], [1e9, 1]]) expect(go(x, z)).toEqual([70, 50]); expect(go(71, 50, 'x')).toEqual([70, 50]); go(71, 50, 1e6); expect(at(a)).toEqual([70, 50]); go(71, 50, 7); expect(a.person!.spot!.f).toBeCloseTo(7 - 2 * Math.PI); expect(w.errors).toEqual([]);
  });
  it('bündelt je Instanz, höchstens zehnmal in der Sekunde, und schweigt, wenn sich nichts bewegt', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); try {
      const w = world(), [a, b, c] = await crowd(w, 3) as [P, P, P]; for (let i = 0; i < 20; i++) { w.clock.t += 50; a.send({ t: 'move', x: 50 + i * 0.1, z: 50, f: 0 }); b.send({ t: 'move', x: 40, z: 50 + i * 0.1, f: 0 }); vi.advanceTimersByTime(50); } const n = c.all('hub.move'); expect(n.length).toBeGreaterThanOrEqual(8); expect(n.length).toBeLessThanOrEqual(10); expect(n[0]!.m.length).toBe(2); expect(c.last('hub.move')!.m.find((m) => m[0] === a.last('hub')!.you)![1]).toBeCloseTo(5190, -2);
      a.send({ t: 'move', x: 51.9, z: 50, f: 0 }); vi.advanceTimersByTime(500); expect(c.all('hub.move').length).toBeLessThanOrEqual(n.length + 1); expect(vi.getTimerCount()).toBe(0);
      c.clear(); c.far!.backlog = 70_000; w.clock.t += 500; a.send({ t: 'move', x: 53, z: 50, f: 0 }); vi.advanceTimersByTime(200); expect(c.all('hub.move')).toEqual([]);
    } finally { vi.useRealTimers(); }
  });
  it('verwirft überzählige Meldungen, trennt dafür aber nicht; erst eine echte Flut', async () => { const w = world(), a = await w.visitor('A'), f = (i: number) => a.send({ t: 'move', x: 50 + (i % 10) / 10, z: 50, f: 0 }); for (let i = 0; i < 150; i++) f(i); expect(a.closed).toBe(false); await a.say({ t: 'quick', ch: 'near', id: 'hello' }); expect(a.lines.length).toBe(1); for (let i = 0; i < 400; i++) f(i); expect(a.closed).toBe(true); await a.connect(); expect(a.last('refuse')!.code).toBe('too_fast'); });
  it('nimmt außerhalb der Zuflucht keine Orte an', async () => { const w = world(), a = await w.player('A'); a.send({ t: 'move', x: 5, z: 5, f: 0 }); await a.solo(); a.send({ t: 'move', x: 5, z: 5, f: 0 }); expect(a.closed).toBe(false); expect(a.person!.spot).toBeNull(); });
});
