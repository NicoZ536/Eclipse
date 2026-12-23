import { describe, expect, it } from 'vitest';
import type { EliteModId } from '../src/contracts/ids';
import { EliteMods } from '../src/sim/registry';
import { run } from './helpers';
import { arenaWorld, hero } from './ai.bot';

const elite = (...mods: EliteModId[]) => { const w = arenaWorld({ seed: 6 }), p = hero(w, 'guardian', 1); p.stats.maxHp = p.hp = 1e6; const e = w.spawnEnemy('drowned', 40, 40, { elite: mods }); return { w, p, e }; };
describe('KI: Elite-Modifikatoren', () => {
  it('kennt alle zehn mit Text und Farbe', () => { const ids: EliteModId[] = ['volatile', 'summoner', 'defiler', 'mender', 'frenzied', 'shielded', 'swift', 'vampiric', 'frostbound', 'stormcharged']; for (const id of ids) { const d = EliteMods.get(id); expect(d.desc.length).toBeGreaterThan(5); expect(d.color).toMatch(/^#/); } });
  it('volatile explodiert verzögert nach dem Tod, auch wenn der Körper verschwindet', () => { const { w, p, e } = elite('volatile'); run(w, 1); p.x = e.x; p.z = e.z + 1; w.damage(p, e, { amount: 1e6, flat: true, element: 'physical' }); run(w, 0.2); const h = p.hp; expect(run(w, 0.8).some((x) => x.type === 'hit' && x.dstId === p.id && x.element === 'fire')).toBe(false); run(w, 0.8); expect(p.hp).toBeLessThan(h); });
  it('summoner ruft Helfer', () => { const { w } = elite('summoner'); run(w, 8); expect(w.state.actors.some((a) => a.defId === 'shadeling')).toBe(true); });
  it('defiler, frostbound und stormcharged legen Bodenflächen', () => { for (const [m, look] of [['defiler', 'poison_pool'], ['frostbound', 'ice_burst'], ['stormcharged', 'lightning_strike']] as const) { const { w } = elite(m); let seen = false; for (let i = 0; i < 900 && !seen; i++) { w.step(); w.drain(); seen = w.state.zones.some((z) => z.look === look); } expect(seen, m).toBe(true); } });
  it('mender heilt Gefährten', () => { const { w, e } = elite('mender'), b = w.spawnEnemy('drowned', 42, 41); run(w, 1); b.hp = b.stats.maxHp * 0.3; expect(run(w, 9).some((x) => x.type === 'heal' && x.srcId === e.id && x.dstId === b.id)).toBe(true); });
  it('shielded baut den Schild wieder auf', () => { const { w, p, e } = elite('shielded'); run(w, 0.5); expect(e.shield).toBeGreaterThan(0); w.damage(p, e, { amount: e.shield * 1.2 + 5, flat: true, element: 'physical' }); expect(e.shield).toBe(0); run(w, 5); expect(e.shield).toBe(0); run(w, 4); expect(e.shield).toBeGreaterThan(0); });
  it('vampiric raubt nur, was der Treffer kostet, ein Riese höchstens 1 % seines Lebens', () => {
    const { w, p, e } = elite('vampiric'); run(w, 1); e.hp = e.stats.maxHp * 0.5; const h = e.hp, hp = p.hp; w.damage(e, p, { amount: 3, flat: true, element: 'physical' }); expect(e.hp - h).toBeGreaterThan(0); expect(e.hp - h).toBeLessThanOrEqual(hp - p.hp + 1e-6);
    const g = w.spawnEnemy('colossus', p.x + 3, p.z, { level: 16, elite: ['vampiric'] }); run(w, 0.1); p.hp = p.stats.maxHp = 1e6; g.mem.bloodAt = 0; g.hp = g.stats.maxHp * 0.5; const b = g.hp; w.damage(g, p, { amount: 1e5, flat: true, element: 'physical' }); expect(g.hp - b).toBeCloseTo(g.stats.maxHp * 0.01, 0);
  });
  it.each([['lost', [], 1], ['lost', ['vampiric', 'mender'], 0.6], ['colossus', ['vampiric', 'mender'], 0.3]] as const)('%s %j: alle Heilungen zusammen bleiben endlich', (id, mods, share) => {
    const { w, p } = elite('swift'), g = w.spawnEnemy(id, p.x + 3, p.z, { level: 9, elite: [...mods] }); let back = 0; for (let i = 0; i < 4000; i++) { g.hp = g.stats.maxHp * 0.5; back += w.heal(null, g, g.stats.maxHp * 0.2); } expect(back).toBeGreaterThan(g.stats.maxHp * share * 0.9); expect(back).toBeLessThanOrEqual(g.stats.maxHp * share + 1);
    p.hp = 1; let own = 0; for (let i = 0; i < 50; i++) { p.hp = 1; own += w.heal(null, p, p.stats.maxHp * 0.2); } expect(own).toBeCloseTo(p.stats.maxHp * 10, 0); // Helden haben keinen Vorrat
  });
  it('vampiric heilt sich, frostbound kühlt aus', () => { const { w, p, e } = elite('vampiric', 'frostbound'); run(w, 1); e.hp = e.stats.maxHp * 0.5; const h = e.hp; w.damage(e, p, { amount: 1, element: 'physical' }); expect(e.hp).toBeGreaterThan(h); expect(w.has(p, 'chill')).toBe(true); });
  it('swift und frenzied erhöhen den Angriffstakt spürbar', () => {
    const rate = (id: 'lost' | 'shadow_hunter' | 'ash_shaman', mods: EliteModId[]) => { const w = arenaWorld({ seed: 6 }), p = hero(w, 'guardian', 1); p.stats.maxHp = p.hp = 1e7; const e = w.spawnEnemy(id, 40, 38, { elite: mods }); e.mem.alert = true; let n = 0; for (let i = 0; i < 3000; i++) { e.hp = e.stats.maxHp * 0.49; w.step(); for (const x of w.drain()) if (x.type === 'cast' && x.actorId === e.id && x.phase === 'active') n++; } return n; };
    for (const id of ['lost', 'shadow_hunter', 'ash_shaman'] as const) { const base = rate(id, ['mender']); expect(rate(id, ['frenzied']), id).toBeGreaterThan(base * 1.2); expect(rate(id, ['swift']), id).toBeGreaterThan(base * 1.08); }
  });
  it('swift ist schneller, frenzied rast unter halbem Leben', () => { const { w, e } = elite('swift', 'frenzied'), n = w.spawnEnemy('drowned', 43, 40); run(w, 0.5); expect(e.stats.moveSpeed).toBeGreaterThan(n.stats.moveSpeed * 1.2); e.hp = e.stats.maxHp * 0.4; run(w, 0.1); expect(w.has(e, 'enrage')).toBe(true); });
});
