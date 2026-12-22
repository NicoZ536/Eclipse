import { describe, expect, it } from 'vitest';
import { fight, arenaWorld, hero } from './ai.bot';
import { run } from './helpers';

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
  it('straft ungebrochene Siegel, ohne sofort zu töten', () => {
    const w = arenaWorld(), p = hero(w, 'guardian', 6), b = w.spawnEnemy('fallen_guardian', 40, 31, { level: 6 }); run(w, 3); b.hp = b.stats.maxHp * 0.6; run(w, 4); b.hp = b.stats.maxHp * 0.3; let lost = 0;
    for (let i = 0; i < 60 * 20; i++) { const h0 = (p.hp = p.stats.maxHp), doom = b.action?.id === 'fg_judgement' && b.action.phase !== 'windup'; w.step(); w.drain(); if (doom) lost += h0 - p.hp; } expect(lost).toBeGreaterThan(p.stats.maxHp * 0.3); expect(lost).toBeLessThan(p.stats.maxHp * 0.8);
  });
});
