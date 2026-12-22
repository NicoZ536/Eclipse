import { describe, expect, it } from 'vitest';
import { fight, arenaWorld, hero } from './ai.bot';
import { run } from './helpers';
import { placeSeals, tickSeals } from '../src/sim/ai/bosses/seals';
import { currentOrder } from '../src/sim/ai/orders';

describe('Boss: Der Gefallene Wächter', () => {
  it('durchläuft alle Phasen und fällt in 2–4 Minuten', () => {
    const f = fight({ region: 'valtheris', boss: true, cls: 'guardian', companion: 'c_healer', seed: 3 }); expect(f.won).toBe(true); expect(f.phases).toEqual([2, 3]); expect(f.time).toBeGreaterThan(100); expect(f.time).toBeLessThan(260);
    expect(f.events.some((e) => e.type === 'bossIntro')).toBe(true); run(f.w, 0.1); expect(f.w.state.zones.filter((z) => z.team === 'foes')).toHaveLength(0); expect(f.w.state.mood.arena).toBe(0);
  });
  it('bricht den Schwur, wenn Spieler und Begleiter je ein Siegel halten', () => {
    const w = arenaWorld(), p = hero(w, 'guardian', 6), c = w.addCompanion(p.id, 'c_healer', 6), b = w.spawnEnemy('fallen_guardian', 40, 31, { level: 6 }); p.stats.maxHp = p.hp = 1e5; c.stats.maxHp = c.hp = 1e5;
    run(w, 3); b.hp = b.stats.maxHp * 0.6; run(w, 4); b.hp = b.stats.maxHp * 0.3; run(w, 3.6); const deadline = w.state.time + 5; while (b.action?.id !== 'fg_judgement' && w.state.time < deadline) run(w, 0.1);
    const seals = w.state.zones.filter((z) => z.tags.includes('seal')); expect(seals).toHaveLength(2); expect(w.damage(p, b, { amount: 5, element: 'physical' })).toBe(0);
    p.x = seals[0]!.x; p.z = seals[0]!.z; const end = w.state.time + 10.5; while (b.action?.id === 'fg_judgement' && w.state.time < end) run(w, 0.1); // Weg des Begleiters dauert je nach Gefahren 3–10 s
    expect(b.action?.id).toBe('stagger'); expect(w.state.zones.some((z) => z.tags.includes('seal'))).toBe(false); expect(p.hp).toBeGreaterThan(9e4);
  });
  it('verlangt beide Siegel zugleich: ein Läufer und ein Untätiger genügen nicht', () => {
    const w = arenaWorld(), p = hero(w, 'guardian', 6), q = hero(w, 'arcanist', 6), b = w.spawnEnemy('fallen_guardian', 40, 31, { level: 6 }); for (const h of [p, q]) h.stats.maxHp = h.hp = 1e6;
    run(w, 3); b.hp = b.stats.maxHp * 0.6; run(w, 4); b.hp = b.stats.maxHp * 0.3; run(w, 3.6); for (let i = 0; i < 100 && b.action?.id !== 'fg_judgement'; i++) run(w, 0.05); const s = w.state.zones.filter((z) => z.tags.includes('seal')); q.x = 40; q.z = 30;
    p.x = s[0]!.x; p.z = s[0]!.z; run(w, 3.5); expect(s[0]!.progress).toBe(1); p.x = s[1]!.x; p.z = s[1]!.z; run(w, 3.5); expect(s[1]!.progress).toBe(1); expect(b.action?.id).toBe('fg_judgement'); q.x = s[0]!.x; q.z = s[0]!.z; run(w, 0.2); expect(b.action?.id).toBe('stagger');
  });
  it('rechnet mit Rückkehrern und Getrennten: Siegelregel folgt der aktuellen Heldenzahl', () => {
    const w = arenaWorld(), p = hero(w, 'guardian', 6), q = hero(w, 'arcanist', 6), b = w.spawnEnemy('fallen_guardian', 40, 35, { level: 6 }); q.mem.absent = true; placeSeals(w, b, [{ x: 34, z: 35 }, { x: 46, z: 35 }], 1, 60); const order = currentOrder(w)!, tick = (s: number) => { let r = 'open'; for (let i = 0; i < s * 60; i++) r = tickSeals(w, b, 1 / 60); return r; };
    p.x = 34; p.z = 35; tick(1.2); expect(order.points[0]!.done).toBe(true); q.mem.absent = false; tick(0.1); expect(order.points[0]!.done).toBe(false); p.x = 46; expect(tick(1.5)).toBe('open'); q.mem.absent = true; expect(tickSeals(w, b, 1 / 60)).toBe('done');
  });
  it('setzt nach einem Taumeln keine alte Kette fort', () => { const w = arenaWorld(), p = hero(w, 'guardian', 6), b = w.spawnEnemy('fallen_guardian', 40, 38, { level: 6 }); p.stats.maxHp = p.hp = 1e6; run(w, 4); b.mem.queue = ['fg_overhead']; w.damage(p, b, { amount: 1, element: 'physical', poise: 5000 }); expect(b.action?.id).toBe('stagger'); run(w, 0.1); expect(b.mem.queue).toHaveLength(0); expect(b.mem.next).toBeGreaterThan(w.state.time + 2); });
  it('straft ungebrochene Siegel, ohne sofort zu töten', () => {
    const w = arenaWorld(), p = hero(w, 'guardian', 6), b = w.spawnEnemy('fallen_guardian', 40, 31, { level: 6 }); run(w, 3); b.hp = b.stats.maxHp * 0.6; run(w, 4); b.hp = b.stats.maxHp * 0.3; let lost = 0;
    for (let i = 0; i < 60 * 24 && !lost; i++) { p.hp = p.stats.maxHp; const h0 = p.hp; w.step(); w.drain(); if (b.action?.id === 'fg_judgement' && b.action.phase === 'active') { for (let k = 0; k < 60; k++) { w.step(); w.drain(); } lost = h0 - p.hp; } } expect(lost).toBeGreaterThan(p.stats.maxHp * 0.3); expect(lost).toBeLessThan(p.stats.maxHp * 0.8);
  });
});
