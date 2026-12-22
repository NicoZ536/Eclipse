import { describe, expect, it } from 'vitest';
import { setupFor, spec } from './helpers';
import { LocalSession } from '../src/app/LocalSession';
import { HostLink } from '../src/net/HostLink';
import { ClientSession } from '../src/net/ClientSession';
import { LoopbackTransport } from '../src/net/transport';
import { sanitizeInput, sanitizeSetup } from '../src/net/validate';
import { Writer, decodeInputs, encodeInputs } from '../src/net/protocol';
import { emptyInput } from '../src/sim/World';
import { BTN, type PlayerInput } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';

function rig(o = { latency: 0.06, jitter: 0.02, loss: 0.05 }) {
  const rng = new Rng(5), setup = setupFor('arcanist', { name: 'Zwei' }), sp = spec('woods', 42), host = new LocalSession(sp, setupFor('guardian'), null, 'host');
  host.world.mem.spawned = Object.fromEntries(host.map.rooms.map((r) => [r.id, true]));
  const link = new HostLink(host, 1, setup); let ht!: LoopbackTransport, ct!: LoopbackTransport, client!: ClientSession;
  const connect = () => { [ht, ct] = LoopbackTransport.pair({ ...o, random: () => rng.next() }); ht.onReliable = (t) => { const m = JSON.parse(t); if (m.t === 'entered') link.entered = true; else if (m.t === 'cmd') host.world.command(link.player.id, m.c); else if (m.t === 'setup') host.world.updateSetup(link.player.id, sanitizeSetup(m.setup)); }; ht.onFast = (b) => link.receive(b); ct.onReliable = (t) => client.onHost(JSON.parse(t)); ct.onFast = (b) => client.onFast(b); };
  connect(); client = new ClientSession(1, sp, link.player.id, setup, ct); link.attach(ht); client.enter();
  const events: any[] = []; let hostInput = emptyInput();
  const run = (sec: number, input: (t: number) => Partial<PlayerInput>) => { for (let i = 0; i < sec * 60; i++) { host.update(1 / 60, hostInput); host.drain(); client.update(1 / 60, { ...emptyInput(), ...input(i / 60) }); events.push(...client.drain()); ht.advance(1 / 60); ct.advance(1 / 60); } };
  return { host, link, client, run, events, transport: () => ht, setHost: (i: Partial<PlayerInput>) => { hostInput = { ...emptyInput(), ...i }; }, drop: () => { link.detach(); client.detach(); }, reconnect: () => { connect(); client.attach(ct); link.attach(ht); } };
}
const me = (c: ClientSession) => c.state.actors.find((a) => a.id === c.localId)!;

describe('Koop-Synchronisierung (Loopback mit Latenz und Verlust)', () => {
  it('repliziert Welt und beide Spieler', () => { const r = rig(); r.run(1.5, () => ({})); expect(r.client.state.actors.filter((a) => a.kind === 'player').map((a) => a.name).sort()).toEqual(['Test', 'Zwei']); expect(r.client.state.interactables.length).toBe(r.host.state.interactables.length); });
  it('sagt eigene Bewegung sofort vorher und bleibt deckungsgleich mit dem Host', () => {
    const r = rig(); r.run(1, () => ({})); const x = me(r.client).x; r.run(0.1, () => ({ mx: 1 })); expect(me(r.client).x).toBeGreaterThan(x + 0.1);
    r.run(3, (t) => ({ mx: Math.sin(t * 2), mz: Math.cos(t * 2) })); r.run(1, () => ({})); expect(Math.hypot(me(r.client).x - r.link.player.x, me(r.client).z - r.link.player.z)).toBeLessThan(0.1);
  });
  it('überträgt Host-Bewegung, Angriffe, Gegner, Tod und Ereignisse', () => {
    const r = rig(); r.run(1, () => ({})); const p = r.link.player, e = r.host.world.spawnEnemy('lost', p.x + 1.5, p.z); e.stats.moveSpeed = 0;
    r.setHost({ mx: 1 }); r.run(0.6, () => ({})); r.setHost({}); r.run(0.6, () => ({})); const h = r.host.state.actors[0]!, hc = r.client.state.actors.find((a) => a.id === h.id)!; expect(Math.hypot(h.x - hc.x, h.z - hc.z)).toBeLessThan(0.15);
    r.run(9, () => ({ aimX: e.x, aimZ: e.z, buttons: BTN.attack })); expect(r.events.some((x) => x.type === 'hit' && x.srcId === p.id && x.dstId === e.id)).toBe(true); expect(e.dead).toBe(true); expect(r.events.some((x) => x.type === 'death' && x.actorId === e.id)).toBe(true); expect(r.client.state.run.loot[p.id]!.xp).toBeGreaterThan(0);
  });
  it('überträgt Projektile und Zonen', () => { const r = rig(); r.run(1, () => ({})); const p = r.host.state.actors[0]!; r.host.world.spawnZone({ look: 'x', element: 'fire', team: 'foes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r: 2 }, arm: 1, life: 1 }); r.host.world.spawnProjectile({ look: 'y', element: 'ice', team: 'heroes', ownerId: p.id, x: p.x, z: p.z, dir: 0, speed: 2, life: 3 }); r.run(0.6, () => ({})); expect(r.client.state.zones.length).toBe(1); expect(r.client.state.zones[0]!.t).toBeGreaterThan(0.2); expect(r.client.state.projectiles.length).toBe(1); expect(Math.abs(r.client.state.projectiles[0]!.x - p.x)).toBeLessThan(1); r.run(2.5, () => ({})); expect(r.client.state.zones.length).toBe(0); });
  it('gleicht Rückstoß und Teleport vom Host aus', () => { const r = rig(); r.run(1, () => ({})); r.host.world.push(r.link.player, 0, 3); r.run(1, () => ({})); expect(Math.abs(me(r.client).z - r.link.player.z)).toBeLessThan(0.1); const s = r.host.world.freeSpot(r.link.player.x + 5, r.link.player.z, 0.5); r.link.player.x = s.x; r.link.player.z = s.z; r.run(1, () => ({})); expect(Math.hypot(me(r.client).x - s.x, me(r.client).z - s.z)).toBeLessThan(0.1); });
  it('setzt nach Verbindungsabbruch mit derselben Figur fort', () => { const r = rig(); r.run(1, () => ({})); const id = r.client.localId; r.drop(); r.host.world.spawnEnemy('colossus', 20, 35); r.run(3, () => ({ mx: 1 })); expect(r.link.player.hp).toBe(r.link.player.stats.maxHp); r.reconnect(); r.run(1.5, () => ({})); expect(r.client.localId).toBe(id); expect(r.client.state.actors.some((a) => a.defId === 'colossus')).toBe(true); expect(Math.hypot(me(r.client).x - r.link.player.x, me(r.client).z - r.link.player.z)).toBeLessThan(0.15); });
  it('bleibt mit 40 Gegnern unter 60 kB/s', () => { const r = rig(); for (let i = 0; i < 40; i++) r.host.world.spawnEnemy('lost', 14 + (i % 6), 32 + (i % 7)); r.run(1, () => ({})); const b = r.transport().bytes; r.run(5, () => ({})); const rate = (r.transport().bytes - b) / 5 / 1024; console.info(`Datenrate Host→Client: ${rate.toFixed(1)} kB/s`); expect(rate).toBeLessThan(60); });
});
describe('Schutz vor Manipulation', () => {
  it('begrenzt unmögliche Charakterwerte', () => { const s = setupFor('shade'); const c = sanitizeSetup({ ...s, level: 999, stats: { ...s.stats, power: 1e9, maxHp: 1e9, critChance: NaN, cdr: 5 }, abilities: ['eclipse_nova', 'x', s.abilities[2], s.abilities[3]], effects: [{ id: 'gibtsnicht', value: 1 }], name: '<img onerror=1>' }); expect(c.level).toBe(30); expect(c.stats.power).toBeLessThan(2000); expect(c.stats.cdr).toBe(0.5); expect(c.stats.critChance).toBeLessThanOrEqual(1); expect(c.abilities[0]).toBe(s.abilities[0]); expect(c.effects).toEqual([]); expect(c.name).not.toContain('<'); expect(() => sanitizeSetup({ classId: 'gott' })).toThrow(); });
  it('normalisiert Eingaben und verwirft kaputte Pakete', () => { const i = sanitizeInput({ seq: 1, mx: 50, mz: 0, aimX: NaN, aimZ: 1e9, buttons: 0xffff, targetId: 0 }, 5, 5); expect(i.mx).toBe(1); expect(i.aimX).toBe(5); expect(i.aimZ).toBe(65); expect(decodeInputs(new Uint8Array([1, 0, 9]))).toBeNull(); const b = encodeInputs(new Writer(), 3, [{ seq: 7, mx: 0.5, mz: -1, aimX: 1, aimZ: 2, buttons: 5, targetId: 9 }]); expect(decodeInputs(b)!.list[0]).toMatchObject({ seq: 7, mx: 0.5, mz: -1, buttons: 5, targetId: 9 }); });
});
