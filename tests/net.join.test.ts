/** Wechsel vom Alleinlauf in die Mission des Servers und Beitritt in eine laufende Übertragung. */
import { describe, expect, it } from 'vitest';
import { setupFor, spec } from './helpers';
import { me } from './net.rig';
import { RoomWorld } from '../server/rooms/RoomWorld';
import { Rng } from '../src/core/rng';
import { dist } from '../src/core/math';
import type { PlayerSetup, SimEvent } from '../src/contracts/sim';
import { repairItem } from '../src/meta/saving/repair';
import { ClientSession } from '../src/net/ClientSession';
import type { HostLink } from '../src/net/HostLink';
import { LoopbackTransport } from '../src/net/transport';
import { World, emptyInput } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';

const LINE = { latency: 0.06, jitter: 0.02, loss: 0.05 };
/** Eine Welt des Servers mit beliebig vielen Browsern an wackligen Leitungen */
function stage(room: RoomWorld) {
  const rng = new Rng(3), l: { c: ClientSession; ht: LoopbackTransport; ct: LoopbackTransport; events: SimEvent[]; link: HostLink }[] = [];
  return {
    l, watch(link: HostLink, setup: PlayerSetup, map?: World['map']) {
      const [ht, ct] = LoopbackTransport.pair({ ...LINE, random: () => rng.next() }), c = new ClientSession(room.session, { ...room.state.spec }, link.player.id, setup, ct, map); ht.onReliable = (t) => { const m = JSON.parse(t); if (m.t === 'entered') link.entered = true; }; ht.onFast = (b) => link.receive(b); ct.onReliable = (t) => c.onServer(JSON.parse(t)); ct.onFast = (b) => c.onFast(b); link.attach(ht); c.enter(); const x = { c, ht, ct, events: [] as SimEvent[], link }; l.push(x); return x;
    },
    run(sec: number, each?: () => void) { for (let i = 0; i < Math.round(sec * 60); i++) { room.step(); for (const x of l) { x.c.update(1 / 60, { ...emptyInput(), mx: Math.sin(i / 40), mz: Math.cos(i / 55) }); x.events.push(...x.c.drain()); x.ht.advance(1 / 60); x.ct.advance(1 / 60); } each?.(); } },
  };
}
const things = (s: World['state']) => ({ actors: s.actors.map((a) => [a.id, a.kind, a.defId, a.tint ?? 0, a.dead]).sort((a, b) => Number(a[0]) - Number(b[0])), gates: s.gates.map((g) => [g.id, g.closed]), things: s.interactables.map((i) => [i.id, i.state]), cleared: s.run.cleared, discovered: s.run.discovered });

describe('Umzug aus dem Alleinlauf', () => {
  it('nutzt die Karte des Browsers weiter, zeigt erst etwas, wenn die Welt steht, und steht dann dort, wo er stand', () => {
    const sp = spec('woods', 42), solo = new World(sp), a = solo.addPlayer(setupFor('guardian')); solo.mem.spawned = Object.fromEntries(solo.map.rooms.map((r) => [r.id, true])); solo.addCompanion(a.id, 'c_healer', 1); for (let i = 0; i < 90; i++) { solo.inputs.set(a.id, { ...emptyInput(), mz: 1, mx: 0.4 }); solo.step(); } solo.drain(); a.hp = Math.round(a.stats.maxHp * 0.6);
    const h = readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(solo, a.id) })))!, before = JSON.stringify(solo.map), room = new RoomWorld(7, { ...sp }, generateLevel(sp)), link = room.add(setupFor('guardian')); takeHandover(room.world, link.player, h, { repair: repairItem, known: new Set() }); expect(dist(link.player.x, link.player.z, a.x, a.z)).toBeLessThan(0.05);
    const s = stage(room), x = s.watch(link, setupFor('guardian'), solo.map); expect(x.c.map).toBe(solo.map); expect(x.c.ready).toBe(false); const at = { x: a.x, z: a.z }; let first: { x: number; z: number } | null = null; for (let i = 0; i < 60; i++) { room.step(); x.c.update(1 / 60, emptyInput()); x.ht.advance(1 / 60); x.ct.advance(1 / 60); if (!first && x.c.ready) first = { x: me(x.c).x, z: me(x.c).z }; }
    expect(first).toBeTruthy(); expect(dist(first!.x, first!.z, at.x, at.z)).toBeLessThan(0.3); expect(me(x.c).hp).toBeCloseTo(link.player.hp, 0); expect(things(x.c.state)).toEqual(things(room.state)); expect(JSON.stringify(solo.map)).toBe(before); expect(x.c.state.actors.some((q) => q.kind === 'companion')).toBe(false);
  });
});

describe('Beitritt in eine laufende Übertragung', () => {
  it('gibt dem Dritten den vollen Stand und den anderen ihn, ohne Lücke und ohne alte Ereignisse', () => {
    const room = new RoomWorld(3, spec('woods', 42)), w = room.world; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); const s = stage(room), a = s.watch(room.add(setupFor('guardian')), setupFor('guardian')), b = s.watch(room.add(setupFor('guardian'), { tint: 1 }), setupFor('guardian')); s.run(1);
    for (let i = 0; i < 6; i++) { const e = w.spawnEnemy('lost', a.link.player.x + 30 + i, a.link.player.z)!; e.mem.alert = false; if (i < 2) w.damage(null, e, { amount: 1e6, flat: true, element: 'physical' }); } s.run(1); const seen = a.events.length; expect(seen).toBeGreaterThan(0);
    const link = room.add(setupFor('guardian'), { tint: 2, beside: a.link.player.id }), c = s.watch(link, setupFor('guardian')); expect(link.player.mem.absent).toBe(true); s.run(1.5);
    for (const x of [a, b, c]) { expect(things(x.c.state)).toEqual(things(room.state)); expect(x.c.state.actors.filter((q) => q.kind === 'player').map((q) => q.tint ?? 0)).toEqual([0, 1, 2]); expect(dist(me(x.c).x, me(x.c).z, x.link.player.x, x.link.player.z)).toBeLessThan(0.6); }
    expect(c.events.filter((e) => e.type === 'death' || (e as { type: string }).type === 'hit')).toEqual([]); for (const x of [a, b, c]) x.events.length = 0; w.emit({ type: 'room', roomId: 2, what: 'cleared' }); s.run(0.5); for (const x of [a, b, c]) expect(x.events.filter((e) => e.type === 'room')).toHaveLength(1);
    room.remove(link); s.l.pop(); s.run(0.6); for (const x of [a, b]) expect(x.c.state.actors.filter((q) => q.kind === 'player')).toHaveLength(2);
  });
});
