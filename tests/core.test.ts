import { describe, expect, it } from 'vitest';
import { BTN, type SimEvent } from '../src/contracts/sim';
import { input, run, world } from './helpers';
describe('Simulationskern', () => {
  it('bewegt den Spieler und hält ihn auf begehbarem Boden', () => { const { w, p } = world({ empty: true }), x = p.x; input(w, p.id, { mx: 1 }); run(w, 1); expect(p.x).toBeGreaterThan(x + 3); input(w, p.id, { mz: -1 }); run(w, 6); expect(w.map.solid[Math.floor(p.z) * w.map.w + Math.floor(p.x)]).toBe(0); });
  it('trifft Gegner im Nahkampf und tötet sie', () => { const { w, p } = world({ empty: true }); const e = w.spawnEnemy('lost', p.x + 1.6, p.z); e.stats.moveSpeed = 0; const ev: SimEvent[] = []; for (let i = 0; i < 360; i++) { input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.attack }); w.step(); ev.push(...w.drain()); } /* Zielen folgt dem Rückstoß */ expect(ev.some((x) => x.type === 'hit' && x.dstId === e.id)).toBe(true); expect(e.dead).toBe(true); });
  it('weicht mit Unverwundbarkeit und Ausdauerkosten aus', () => { const { w, p } = world({ empty: true }); const e = w.spawnEnemy('lost', p.x + 5, p.z); input(w, p.id, { mx: 1, buttons: BTN.dodge }); run(w, 0.05); expect(p.action?.id).toBe('dodge'); expect(p.stamina).toBeLessThan(80); expect(w.damage(e, p, { amount: 1, element: 'physical' })).toBe(0); });
  it('beendet den Lauf, wenn alle Helden fallen', () => { const { w, p } = world({ empty: true }); w.damage(null, p, { amount: 1e6, flat: true, element: 'physical' }); run(w, 0.1); expect(p.downed).toBe(true); expect(w.state.run.phase).toBe('failed'); });
  it('ist bei gleichem Startwert deterministisch', () => { const a = world({ seed: 9 }), b = world({ seed: 9 }); for (const x of [a, b]) { input(x.w, x.p.id, { mx: 1, buttons: BTN.attack }); run(x.w, 5); } expect(JSON.stringify(a.w.state)).toBe(JSON.stringify(b.w.state)); });
});
