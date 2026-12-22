import { describe, expect, it } from 'vitest';
import { setupFor } from './helpers';
import { me, rig } from './net.rig';
import { sanitizeInput, sanitizeSetup } from '../src/net/validate';
import { Writer, decodeInputs, encodeInputs } from '../src/net/protocol';
import { BTN } from '../src/contracts/sim';

describe('Koop-Synchronisierung (Loopback mit Latenz und Verlust)', () => {
  it('repliziert Welt und beide Spieler', () => { const r = rig(); r.run(1.5, () => ({})); expect(r.client.state.actors.filter((a) => a.kind === 'player').map((a) => a.name).sort()).toEqual(['Test', 'Zwei']); expect(r.client.state.interactables.length).toBe(r.host.state.interactables.length); });
  it('sagt eigene Bewegung sofort vorher und bleibt deckungsgleich mit dem Server', () => {
    const r = rig(); r.run(1, () => ({})); const x = me(r.client).x; r.run(0.1, () => ({ mx: 1 })); expect(me(r.client).x).toBeGreaterThan(x + 0.1);
    r.run(3, (t) => ({ mx: Math.sin(t * 2), mz: Math.cos(t * 2) })); r.run(1, () => ({})); expect(Math.hypot(me(r.client).x - r.link.player.x, me(r.client).z - r.link.player.z)).toBeLessThan(0.1);
  });
  it('überträgt fremde Bewegung, Angriffe, Gegner, Tod und Ereignisse', () => {
    const r = rig(); r.run(1, () => ({})); const p = r.link.player, e = r.host.world.spawnEnemy('lost', p.x + 1.5, p.z); e.stats.moveSpeed = 0;
    r.setHost({ mx: 1 }); r.run(0.6, () => ({})); r.setHost({}); r.run(0.6, () => ({})); const h = r.host.state.actors[0]!, hc = r.client.state.actors.find((a) => a.id === h.id)!; expect(Math.hypot(h.x - hc.x, h.z - hc.z)).toBeLessThan(0.15);
    r.run(9, () => ({ aimX: e.x, aimZ: e.z, buttons: BTN.attack })); expect(r.events.some((x) => x.type === 'hit' && x.srcId === p.id && x.dstId === e.id)).toBe(true); expect(e.dead).toBe(true); expect(r.events.some((x) => x.type === 'death' && x.actorId === e.id)).toBe(true); expect(r.client.state.run.loot[p.id]!.xp).toBeGreaterThan(0);
  });
  it('überträgt Projektile und Zonen', () => { const r = rig(); r.run(1, () => ({})); const p = r.host.state.actors[0]!; r.host.world.spawnZone({ look: 'x', element: 'fire', team: 'foes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r: 2 }, arm: 1, life: 1 }); r.host.world.spawnProjectile({ look: 'y', element: 'ice', team: 'heroes', ownerId: p.id, x: p.x, z: p.z, dir: 0, speed: 2, life: 3 }); r.run(0.6, () => ({})); expect(r.client.state.zones.length).toBe(1); expect(r.client.state.zones[0]!.t).toBeGreaterThan(0.2); expect(r.client.state.projectiles.length).toBe(1); expect(Math.abs(r.client.state.projectiles[0]!.x - p.x)).toBeLessThan(1); r.run(2.5, () => ({})); expect(r.client.state.zones.length).toBe(0); });
  it('gleicht Rückstoß und Teleport vom Server aus', () => { const r = rig(); r.run(1, () => ({})); r.host.world.push(r.link.player, 0, 3); r.run(1, () => ({})); expect(Math.abs(me(r.client).z - r.link.player.z)).toBeLessThan(0.1); const s = r.host.world.freeSpot(r.link.player.x + 5, r.link.player.z, 0.5); r.link.player.x = s.x; r.link.player.z = s.z; r.run(1, () => ({})); expect(Math.hypot(me(r.client).x - s.x, me(r.client).z - s.z)).toBeLessThan(0.1); });
  it('setzt nach Verbindungsabbruch mit derselben Figur fort', () => { const r = rig(); r.run(1, () => ({})); const id = r.client.localId; r.drop(); r.host.world.spawnEnemy('colossus', 20, 35); r.run(3, () => ({ mx: 1 })); expect(r.link.player.hp).toBe(r.link.player.stats.maxHp); r.reconnect(); r.run(1.5, () => ({})); expect(r.client.localId).toBe(id); expect(r.client.state.actors.some((a) => a.defId === 'colossus')).toBe(true); expect(Math.hypot(me(r.client).x - r.link.player.x, me(r.client).z - r.link.player.z)).toBeLessThan(0.15); });
  it('bleibt mit 40 Gegnern unter 60 kB/s', () => { const r = rig(), { x, z } = r.link.player; for (let i = 0; i < 40; i++) r.host.world.spawnEnemy('lost', x - 3 + (i % 6), z - 3 + (i % 7)); r.run(1, () => ({})); const b = r.transport().bytes; r.run(5, () => ({})); const rate = (r.transport().bytes - b) / 5 / 1024; console.info(`Datenrate Server→Browser: ${rate.toFixed(1)} kB/s`); expect(rate).toBeLessThan(60); expect(rate).toBeGreaterThan(15); /* sonst standen sie außer Sicht */ });
  it('hält nach einem Funkloch nicht mit Altem auf: Schnappschüsse ruhen, bis der Empfänger aufholt', () => {
    const r = rig({ latency: 0.05, jitter: 0, loss: 0 }), t = r.transport(), sizes: number[] = []; r.run(1); const send = t.sendFast.bind(t); t.sendFast = (b) => { sizes.push(b.length); send(b); };
    r.run(1); expect(sizes.length).toBe(20); sizes.length = 0; t.backlog = 100_000; r.run(1, () => ({ mx: 1 })); expect(sizes.length).toBe(0); expect(r.link.skipped).toBeGreaterThan(15); t.backlog = 0; r.run(0.5); expect(sizes.length).toBeGreaterThan(5);
    // Ein Webserver davor nimmt alles sofort ab; dann zählt nur, was der Browser bestätigt.
    t.onFast = null; sizes.length = 0; r.run(4); expect(sizes.length).toBeGreaterThan(5); expect(sizes.length).toBeLessThan(30); t.onFast = (b) => r.link.receive(b); r.run(1); sizes.length = 0; r.run(1); expect(sizes.length).toBe(20); expect(me(r.client).x).toBeCloseTo(r.link.player.x, 0);
  });
  it('meldet das Betreten nach, wenn dabei gerade die Leitung fehlte', () => { const r = rig(); r.run(0.5); r.drop(); (r.client as any).wanted = false; r.client.enter(); expect(r.link.entered).toBe(false); r.reconnect(); r.run(0.5); expect(r.link.entered).toBe(true); });
  it('baut den Eingabepuffer nach einer Lücke wieder ab', () => {
    const r = rig({ latency: 0.05, jitter: 0, loss: 0 }), t = r.transport(), q = () => (r.link as any).queue.length as number; r.run(2, () => ({ mx: 0.2 })); const receive = t.onFast!; let held: Uint8Array[] = []; t.onFast = (b) => held.push(b); r.run(0.3, () => ({ mx: 0.2 })); t.onFast = receive; for (const b of held) receive(b); r.run(0.1, () => ({ mx: 0.2 })); expect(q()).toBeGreaterThan(4); r.run(12, () => ({ mx: 0.2 })); expect(q()).toBeLessThanOrEqual(3);
  });
  it.each([0, BTN.dodge])('verliert nach einer langen Lücke keinen Tastendruck und springt nicht weit zurück (%i)', (press) => {
    const r = rig({ latency: 0.05, jitter: 0, loss: 0 }), t = r.transport(); r.run(1.5); const receive = t.onFast!, fast = t.sendFast.bind(t), held: Uint8Array[] = []; t.onFast = (b) => held.push(b); t.sendFast = () => {}; r.run(1.4, (s) => ({ mx: s < 1.2 ? 1 : 0, buttons: s < 0.05 ? press : 0 }));
    const x = me(r.client).x; for (const b of held) receive(b); t.onFast = receive; t.sendFast = fast; r.run(1); expect(r.hostEvents.some((e) => e.type === 'dodge' && e.actorId === r.link.player.id)).toBe(!!press); if (!press) expect(x - r.link.player.x).toBeLessThan(3.5);
  });
  it('zeigt auch den zweiten Tod eines Mitspielers', () => { const r = rig(); r.run(1); const h = r.host.state.actors[0]!, c = () => r.client.state.actors.find((a) => a.id === h.id)!; for (let n = 0; n < 2; n++) { h.dead = true; h.deadT = 0; r.run(1); expect(c().dead).toBe(true); expect(c().deadT).toBeGreaterThan(0.3); expect(c().deadT).toBeLessThan(1.2); h.dead = false; r.run(0.6); expect(c().dead).toBe(false); } });
  it('hält die Blutungszeit an, solange ein Gefährte aufhilft', () => {
    const r = rig({ latency: 0.05, jitter: 0, loss: 0 }); r.run(1); const h = r.host.state.actors[0]!, c = () => r.client.state.actors.find((a) => a.id === h.id)!; h.downed = true; h.bleedout = 20; h.revive = 0; const step = r.host.world.step.bind(r.host.world); let help = false, up = 0; r.host.world.step = (...a: []) => { step(...a); h.downed = true; h.bleedout = 20; h.revive = up = help ? Math.min(0.95, up + 1 / 180) : 0; };
    r.run(0.5); help = true; r.run(0.3); const at = c().bleedout; r.run(2); expect(at - c().bleedout).toBeLessThan(0.3);
  });
  it('zeigt alte Leichen nach der Rückkehr nicht noch einmal beim Zerfallen', () => { const r = rig(), p = r.link.player, e = r.host.world.spawnEnemy('lost', p.x + 1.5, p.z); r.run(1); e.dead = true; e.deadT = 2; r.drop(); r.reconnect(); (r.client as any).state.actors = []; r.run(0.3); const c = r.client.state.actors.find((a) => a.id === e.id); expect(c?.deadT).toBeGreaterThan(1.9); });
});
describe('Schutz vor Manipulation', () => {
  it('begrenzt unmögliche Charakterwerte', () => { const s = setupFor('shade'); const c = sanitizeSetup({ ...s, level: 999, stats: { ...s.stats, power: 1e9, maxHp: 1e9, critChance: NaN, cdr: 5 }, abilities: ['eclipse_nova', 'x', s.abilities[2], s.abilities[3]], effects: [{ id: 'gibtsnicht', value: 1 }], name: '<img onerror=1>' }); expect(c.level).toBe(30); expect(c.stats.power).toBeLessThan(2000); expect(c.stats.cdr).toBe(0.5); expect(c.stats.critChance).toBeLessThanOrEqual(1); expect(c.abilities[0]).toBe(s.abilities[0]); expect(c.effects).toEqual([]); expect(c.name).not.toContain('<'); expect(() => sanitizeSetup({ classId: 'gott' })).toThrow(); });
  it('normalisiert Eingaben und verwirft kaputte Pakete', () => { const i = sanitizeInput({ seq: 1, mx: 50, mz: 0, aimX: NaN, aimZ: 1e9, buttons: 0xffff, targetId: 0 }, 5, 5); expect(i.mx).toBe(1); expect(i.aimX).toBe(5); expect(i.aimZ).toBe(65); expect(decodeInputs(new Uint8Array([1, 0, 9]))).toBeNull(); const b = encodeInputs(new Writer(), 3, 77, [{ seq: 7, mx: 0.5, mz: -1, aimX: 1, aimZ: 2, buttons: 5, targetId: 9 }]); expect(decodeInputs(b)).toMatchObject({ session: 3, seen: 77 }); expect(decodeInputs(b)!.list[0]).toMatchObject({ seq: 7, mx: 0.5, mz: -1, buttons: 5, targetId: 9 }); });
});
