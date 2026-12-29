/** Schlechte Leitung: Die eigene Figur steht beim Server dort, wo ihr Browser sie vorhersagte. Die Leitung ist hier geordnet wie der WebSocket über TCP; ein Aussetzer hält alles dahinter auf. */
import { describe, expect, it } from 'vitest';
import { Clock } from '../server/rooms/clock';
import { BTN, type PlayerInput } from '../src/contracts/sim';
import { Writer, encodeInputs } from '../src/net/protocol';
import { emptyInput } from '../src/sim/World';
import type { ClassId } from '../src/contracts/ids';
import { me, rig } from './net.rig';

type Rig = ReturnType<typeof rig>;
const CLASSES: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'];
const line = (rtt: number, jitter: number, stall = 0) => ({ latency: rtt / 2000, jitter: jitter / 1000, loss: 0, ordered: true, ...(stall ? { stall: { share: stall, sec: 0.2 + rtt / 1000 } } : {}) });
/** Meter, um die der Server die eigene Figur versetzt */
const shifted = (r: Rig) => { const c = r.client as any, l: number[] = [], f = c.reconcile.bind(c); c.reconcile = (s: unknown) => { const { x, z } = c.me; f(s); const e = Math.hypot(c.me.x - x, c.me.z - z); if (e > 0.03) l.push(e); }; return () => l.reduce((a, b) => a + b, 0); };
const walk = (t: number): Partial<PlayerInput> => ({ mx: Math.sin(t * 1.3), mz: Math.cos(t * 1.3), buttons: Math.floor(t * 10) % 15 === 0 ? BTN.dodge : 0 });
const fight = (r: Rig) => { let n = 0; return (): Partial<PlayerInput> => { n++; const m = me(r.client), e = r.client.state.actors.filter((x) => x.kind === 'enemy' && !x.dead).sort((x, y) => Math.hypot(x.x - m.x, x.z - m.z) - Math.hypot(y.x - m.x, y.z - m.z))[0]; if (!e) return {}; const d = Math.hypot(e.x - m.x, e.z - m.z), go = d > 1.8 ? 1 / d : 0; return { aimX: e.x, aimZ: e.z, mx: (e.x - m.x) * go, mz: (e.z - m.z) * go, buttons: (d < 2 && n % 8 < 4 ? BTN.attack : 0) | (n % 90 < 4 ? BTN.dodge : 0) }; }; };
const brawl = (r: Rig) => { r.host.world.status(r.link.player, 'invulnerable', 100); for (let i = 0; i < 6; i++) { const e = r.host.world.spawnEnemy('lost', r.link.player.x + Math.sin(i) * 4, r.link.player.z + Math.cos(i) * 4, { level: 1 }); e.stats.maxHp = e.hp = 1e5; } };

describe('Schlechte Leitung', () => {
  it.each(CLASSES)('versetzt %s bei 200 ms und 50 ms Schwankung nicht, weder beim Laufen und Rollen noch im Kampf', (cls) => {
    // vorher in 12 s Kampf: 8 bis 9 m auf dem Prüfstand, bis 19 m im Browser
    const w = rig(line(200, 50), cls); w.run(2); const a = shifted(w); w.run(12, walk); expect(a(), 'Laufen').toBeLessThan(0.1);
    const r = rig(line(200, 50), cls); r.run(2); brawl(r); const b = shifted(r); r.run(12, fight(r)); expect(r.hostEvents.some((e) => e.type === 'hit' && e.srcId === r.link.player.id)).toBe(true); expect(b(), 'Kampf').toBeLessThan(0.5);
  });
  it.each([['guardian', 0.5], ['shade', 4 /* der Schattenstoß versetzt ihn in den Rücken des wirklichen Gegners */], ['arcanist', 0.5], ['soulcaller', 0.5]] as const)('bleibt auch in einer Horde mit Fähigkeiten, fallenden Gegnern und Rollen beieinander: %s', (cls, most) => {
    // vorher in 20 s: 4 bis 36 m. Vorstoß, Ketten und Rollen müssen auf beiden Seiten im selben Schritt und auf dasselbe Ziel gehen.
    const r = rig(line(200, 50), cls); r.run(2); const w = r.host.world, p = r.link.player; w.status(p, 'invulnerable', 100);
    for (let i = 0; i < 14; i++) { const e = w.spawnEnemy((['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'] as const)[i % 4]!, p.x + Math.sin(i * 2.4) * 5, p.z + Math.cos(i * 2.4) * 5, { level: 1 }); e.stats.maxHp = e.hp = 1e5; }
    r.run(0.5); /* eben erst Erschienene kennt der Browser noch nicht */ const go = fight(r), a = shifted(r); let n = 0; r.run(20, () => { const i = go(), t = Math.floor(n++ / 6); return { ...i, buttons: (i.buttons ?? 0) | (t % 31 === 0 ? BTN.a1 << (Math.floor(n / 60) % 4) : 0) }; }); expect(a()).toBeLessThan(most);
  });
  it('hält auch Aussetzern stand: Die Figur wartet auf ihre Eingaben und holt sie nach', () => {
    const r = rig(line(150, 40, 0.01), 'shade'); r.run(2); const a = shifted(r); let held = 0; r.run(20, walk, () => { if (r.host.world.held.has(r.link.player.id)) held++; }); expect(held, 'es gab Aussetzer').toBeGreaterThan(30); expect(a()).toBeLessThan(0.3);
  });
  it('rechnet auf dem Gerät mit genau der Eingabe, die beim Server ankommt', () => {
    const r = rig(line(100, 20)), used: string[] = [], came: string[] = [], c = r.client as any, step = c.pred.stepPredicted.bind(c.pred), w = r.host.world, id = r.link.player.id; c.pred.stepPredicted = (...x: unknown[]) => { const i = c.pred.inputs.get(c.me.id); used.push(JSON.stringify([i.seq, i.mx, i.mz, i.aimX, i.aimZ, i.buttons])); step(...x); };
    const take = (r.link as any).take.bind(r.link); (r.link as any).take = (x: PlayerInput) => { take(x); const i = w.inputs.get(id)!; came.push(JSON.stringify([i.seq, i.mx, i.mz, i.aimX, i.aimZ, i.buttons])); };
    r.run(3, (t) => ({ mx: Math.sin(t * 1.3), mz: Math.cos(t * 1.3), aimX: r.link.player.x + Math.sin(t), aimZ: r.link.player.z + Math.cos(t), buttons: BTN.sprint })); const known = new Set(used); expect(came.length).toBeGreaterThan(120); expect(came.filter((x) => !known.has(x))).toEqual([]);
  });
  it('schenkt niemandem Schritte: Wer eine Lücke nachholt, war danach nicht weiter als ohne sie', () => {
    const go = (hold: boolean) => { const r = rig(line(60, 0)), t = r.transport(); r.run(1.5); const from = { x: r.link.player.x, z: r.link.player.z }, receive = t.onFast!, kept: Uint8Array[] = []; const walkOn = () => ({ mx: 0.3 }); if (hold) t.onFast = (b) => kept.push(b); r.run(0.35, walkOn); if (hold) { t.onFast = receive; for (const b of kept) receive(b); } r.run(1.5, walkOn); return Math.hypot(r.link.player.x - from.x, r.link.player.z - from.z); };
    const free = go(false), late = go(true); expect(free).toBeGreaterThan(1.5); expect(late).toBeLessThanOrEqual(free + 0.05); expect(late).toBeGreaterThan(free - 0.15);
  });
  it('lässt keinen schneller laufen, der mehr Eingaben schickt als Zeit vergeht', () => {
    const r = rig(line(0, 0)); r.run(1.5, () => ({ mx: 0.3 })); const c = r.client as any, x = r.link.player.x, up = c.update.bind(c); c.update = (dt: number, i: PlayerInput) => { up(dt, i); up(dt, i); }; r.run(3, () => ({ mx: 0.3 })); expect(r.link.player.x - x).toBeLessThan(3.3 * 0.3 * r.link.player.stats.moveSpeed);
  });
  it('friert niemanden ein: Schweigt die Leitung länger, läuft die Figur aus und handelt nicht weiter', () => {
    const r = rig(line(0, 0)), t = r.transport(), p = r.link.player; r.run(1.5, () => ({ mx: 0.5 })); t.onFast = () => {}; r.run(0.4, () => ({ mx: 0.5 })); expect(r.host.world.held.has(p.id)).toBe(true); r.run(1, () => ({ mx: 0.5 })); expect(r.host.world.held.has(p.id)).toBe(false); expect(Math.hypot(p.vx, p.vz)).toBeLessThan(0.05);
    r.drop(); r.run(0.1); expect(r.host.world.held.size + r.host.world.sight.size).toBe(0);
  });
  it('rollt keinen erschöpften Wächter, dessen Gerät die Rolle verweigert hat', () => {
    // Seine Hiebe geben Ausdauer; der Server weiß davon eine Leitungslänge früher. Vorher: 6 bis 12 m Versatz in 30 s
    const r = rig(line(120, 30), 'guardian'); r.run(2); brawl(r); const go = fight(r), a = shifted(r); let n = 0, tired = 0;
    r.run(20, () => { n++; const i = go(); return Math.floor(n / 240) % 2 ? { mx: Math.sin(n / 35), mz: Math.cos(n / 35), buttons: BTN.sprint | (n % 70 < 4 ? BTN.dodge : 0) } : { ...i, buttons: i.buttons! | (n % 50 < 4 ? BTN.dodge : 0) }; }, () => { if (r.link.player.stamina < 16) tired++; });
    expect(tired, 'er war oft erschöpft').toBeGreaterThan(200); expect(a()).toBeLessThan(1.5);
  });
  it('schaukelt eine Korrektur neben einer Wand nicht auf', () => {
    // Der Weg nach der Korrektur wurde starr mitverschoben, auch in Wände: 11,3 m in 44 Rucken nach einer Sekunde Funkloch, in der er 5 m läuft
    const r = rig(line(250, 40), 'guardian'), way = (t: number) => ({ mx: Math.sin(t * 1.3), mz: Math.cos(t * 1.3) }); r.run(2); const c = r.client as any, l: number[] = [], f = c.reconcile.bind(c); c.reconcile = (s: unknown) => { const { x, z } = c.me; f(s); const e = Math.hypot(c.me.x - x, c.me.z - z); if (e > 0.03) l.push(e); };
    const t = r.transport(), receive = t.onFast!, kept: Uint8Array[] = []; r.run(1, way); t.onFast = (b) => kept.push(b); r.run(1, way); t.onFast = receive; for (const b of kept) receive(b); r.run(3, way);
    expect(l.length, 'das Loch war länger als die Wartezeit').toBeGreaterThan(0); expect(l.length).toBeLessThan(5); expect(l.reduce((a, b) => a + b, 0)).toBeLessThan(2);
  });
  it('versetzt niemanden, wenn der Dienst selbst Schritte auslässt', () => {
    // Über 100 ms Rückstand verfallen (server/rooms/clock). Die Eingaben dieser Zeit verfielen mit: 0,7 m nach 0,2 s, 2,9 m nach 0,7 s
    const r = rig(line(120, 20), 'guardian'), way = (t: number) => ({ mx: Math.sin(t * 1.3), mz: Math.cos(t * 1.3) }); r.run(2); const a = shifted(r), step = r.room.step.bind(r.room); let skip = 0;
    r.room.step = () => { if (!skip) return step(); if (!--skip) r.room.late(30); }; r.run(1, way); skip = 30; r.run(3, way); expect(a()).toBeLessThan(0.1);
  });
  it('meldet verfallene Zeit an alle Welten', async () => {
    const late: number[] = [], c = new Clock(() => true, () => {}, (n) => late.push(n)), nap = (ms: number) => new Promise((ok) => setTimeout(ok, ms)); c.start(); await nap(40);
    for (const end = performance.now() + 400; performance.now() < end; ); await nap(40); c.stop(); // so lange kam der Hauptfaden zu nichts
    expect(late.reduce((a, b) => a + b, 0)).toBeGreaterThan(15); expect(c.dropped).toBeGreaterThan(250);
  });
  it('lässt auch von wenigen Millimetern nichts übrig', () => {
    // Der Ort ging auf Zentimeter gerundet hinaus, und erst ab 3 cm wurde berichtigt: Aus dem Rest wurde an Ecken ein Sprung
    const r = rig(line(120, 20), 'shade'); r.run(2); const p = r.link.player, c = r.client as any; p.x += 0.004; p.z -= 0.003; r.run(1, () => ({ mx: 0.4 })); let rest = 0;
    r.run(3, (t) => ({ mx: Math.sin(t * 2) * 0.6, mz: Math.cos(t * 2) * 0.6 }), () => { const h = c.hist.find((q: any) => q.seq === (r.link as any).consumed); if (h) rest = Math.max(rest, Math.hypot(h.x - p.x, h.z - p.z)); }); expect(rest).toBeLessThan(0.001);
  });
  it('kennt die Abklingzeiten genau so wie der Server, auch nach Aussetzern', () => {
    // vorher auf Zehntel gerundet und nach geschätzter Uhr: An der Grenze setzte das Gerät eine Fähigkeit ein, die der Server ablehnte, und umgekehrt
    const r = rig(line(120, 30, 0.01), 'guardian'); r.run(2); brawl(r); const go = fight(r), c = r.client as any, p = r.link.player; let n = 0, seen = 0, off = 0, last = -1;
    r.run(25, () => { n++; const i = go(); return { ...i, buttons: i.buttons! | (n % 41 < 4 ? BTN.a1 << (Math.floor(n / 41) % 4) : 0) }; }, () => {
      const at = (r.link as any).consumed as number, h = c.hist.find((q: any) => q.seq === at + 1); if (!h || at === last) return; last = at;
      for (const k of new Set([...Object.keys(p.cooldowns), ...Object.keys(h.cd)])) { seen++; if (Math.abs((p.cooldowns[k] ?? 0) - (h.cd[k] ?? 0)) > 0.05) off++; }
    });
    expect(seen).toBeGreaterThan(500); expect(off / seen).toBeLessThan(0.01);
  });
  describe('schenkt dem nichts, der Eingaben zurückhält', () => {
    /** Anteil der Schritte, in denen ihn ein Hieb von vorn nicht träfe, wenn nur alle `gap` Schritte eine Eingabe kommt */
    const safe = (gap: number, buttons: (n: number) => number) => {
      const r = rig(line(0, 0), 'guardian'), w = r.host.world, p = r.link.player, out = new Writer(); r.run(1); r.transport().onFast = () => {}; let seq = 1e3, none = 0; const all = 900, foe = w.spawnEnemy('lost', p.x, p.z + 1, { level: 1 }); foe.stats.maxHp = foe.hp = 1e9; w.status(foe, 'stun', 1e4);
      for (let t = 0; t < all; t++) {
        if (t % gap === 0) r.link.receive(encodeInputs(out, 1, w.state.tick, [{ ...emptyInput(), seq: ++seq, aimX: p.x, aimZ: p.z + 3, buttons: buttons(t / gap) }]).slice()); r.room.step();
        const was = p.stamina; p.mem.parried = []; p.hp = p.stats.maxHp; w.damage(foe, p, { amount: 1, flat: true, element: 'physical', x: p.x + Math.sin(p.facing), z: p.z + Math.cos(p.facing), poise: 0 }); if (p.hp === p.stats.maxHp) none++; p.stamina = was; w.drain();
      }
      return none / all;
    };
    const roll = (n: number) => (n % 2 ? BTN.dodge : 0), parry = (n: number) => (n % 40 < 20 ? BTN.guard : 0);
    it.each([['Rolle', roll], ['Parade', parry]] as const)('%s: Niemand ist länger geschützt als mit lückenlosen Eingaben', (_, b) => {
      const fair = safe(1, b); expect(fair).toBeGreaterThan(0.1); for (const gap of [10, 45]) expect(safe(gap, b), `alle ${gap} Schritte`).toBeLessThan(fair); // vorher bis 0,64
    });
    it('lässt ihn nicht wieder auf ein älteres Bild zielen', () => {
      const r = rig(line(0, 0)), w = r.host.world, p = r.link.player, out = new Writer(); r.run(1); r.transport().onFast = () => {}; const e = w.spawnEnemy('lost', p.x + 2, p.z, { level: 1 }); w.status(e, 'stun', 100); let seq = 1e3;
      const put = (seen: number) => { r.link.receive(encodeInputs(out, 1, seen, [{ ...emptyInput(), seq: ++seq, aimX: p.x, aimZ: p.z }]).slice()); r.room.step(); }; const sent = () => { for (let i = 0; i < 3; i++) put(w.state.tick); let t = 0; for (const k of (r.room as any).views.keys()) t = k; return t; };
      const old = sent(); e.x += 5; const late = sent(); for (let i = 0; i < 4; i++) put(late); expect(w.seenBy(p, e).x).toBeCloseTo(e.x, 1); for (let i = 0; i < 4; i++) put(old); expect(w.seenBy(p, e).x).toBeCloseTo(e.x, 1);
    });
  });
});
