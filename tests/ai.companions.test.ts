import { describe, expect, it } from 'vitest';
import type { CompanionId, SummonId } from '../src/contracts/ids';
import { COMPANION_IDS } from '../src/contracts/ids';
import { Companions } from '../src/sim/registry';
import { dist } from '../src/core/math';
import { input, run } from './helpers';
import { arenaWorld, fight, hero } from './ai.bot';
import { area } from '../src/sim/ai/kit';
import { gearCurve } from '../src/sim/ai';
import { placeSeals } from '../src/sim/ai/bosses/seals';

const duo = (id: CompanionId, r = 16, seed = 4) => { const w = arenaWorld({ seed, r }), p = hero(w, 'guardian', 5), c = w.addCompanion(p.id, id, 5); return { w, p, c }; };
describe('KI: Begleiter', () => {
  it.each(COMPANION_IDS)('%s folgt, ohne im Weg zu stehen', (id) => { const { w, p, c } = duo(id); input(w, p.id, { mz: -1 }); run(w, 3.5); expect(dist(c.x, c.z, p.x, p.z)).toBeLessThan(5.5); input(w, p.id, {}); run(w, 2); const x = c.x, z = c.z; run(w, 2); expect(dist(c.x, c.z, x, z)).toBeLessThan(0.5); expect(dist(c.x, c.z, p.x, p.z)).toBeGreaterThan(1.1); });
  it.each(COMPANION_IDS)('%s setzt alle Fähigkeiten sinnvoll ein', (id) => {
    const used = new Set<string>(); for (const [seed, foes] of [[1, ['lost', 'lost', 'lost', 'cursed_knight']], [2, ['drowned', 'drowned', 'soul_eater', 'tide_priest']], [3, ['colossus', 'lost', 'lost', 'shadow_hunter', 'thorn_beast']]] as const) for (const cls of ['shade', 'arcanist'] as const) for (const k of fight({ region: 'sanctum', foes: [...foes], cls, companion: id, seed, max: 60, alert: 0, difficulty: 'veteran' }).casts.keys()) used.add(k);
    // Bedrängte Gruppe: Schutz und Heilung sind erst sinnvoll, wenn jemand ernsthaft verletzt ist. Endet, sobald alles beobachtet wurde.
    const missing = () => Companions.get(id).abilities.some((a) => !used.has(a));
    for (const cls of ['shade', 'arcanist'] as const) for (const seed of [1, 2]) if (missing()) for (const k of fight({ region: 'sanctum', foes: ['colossus', 'cursed_knight', 'lost', 'shadow_hunter', 'tide_priest'], cls, companion: id, seed, max: 50, alert: 0.4, difficulty: 'nightmare' }).casts.keys()) used.add(k);
    for (const a of Companions.get(id).abilities) expect(used, a).toContain(a);
  });
  it('belebt den gefallenen Spieler wieder', () => { for (const id of COMPANION_IDS) { const { w, p, c } = duo(id); c.x = 47; w.damage(null, p, { amount: 1e6, flat: true, element: 'physical' }); expect(p.downed).toBe(true); expect(run(w, 9).some((e) => e.type === 'revived' && e.actorId === p.id && e.byId === c.id), id).toBe(true); } });
  it('verlässt angekündigte Flächen rechtzeitig, auch wenn der Spieler im Weg steht', () => {
    const fails: string[] = []; for (let seed = 1; seed <= 20; seed++) {
      const { w, p, c: first } = duo(COMPANION_IDS[seed % 4]!, 16, seed), e = w.spawnEnemy('lost', 40, 24), at = { x: p.x, z: p.z }; e.stats.moveSpeed = 0; let c = first;
      for (let i = 0; i < 6; i++) { if (i) { w.removeActor(c.id); p.x = at.x; p.z = at.z; c = w.addCompanion(p.id, COMPANION_IDS[(seed + i) % 4]!, 5); } run(w, 0.5 + i * 0.2); const h = c.hp; area(w, e, { x: c.x + (i % 3) * 0.4, z: c.z, shape: { k: 'circle', r: 2.4 }, look: 't', element: 'fire', arm: 1, dmg: 2 }); run(w, 1.3); if (c.hp < h - 1) fails.push(`${seed}/${i}`); }
    } expect(fails).toEqual([]);
    // Spieler genau zwischen Begleiter und jeder Himmelsrichtung
    const { w, p, c } = duo('c_arcanist'), e = w.spawnEnemy('lost', 40, 21); e.stats.moveSpeed = 0;
    for (let k = 0; k < 16; k++) { const an = (k / 16) * Math.PI * 2; run(w, 2.5); c.x = 40; c.z = 35; c.action = null; c.stamina = 100; p.x = 40 + Math.sin(an) * 0.95; p.z = 35 + Math.cos(an) * 0.95; const h = (c.hp = c.stats.maxHp); area(w, e, { x: c.x, z: c.z, shape: { k: 'circle', r: 2.4 }, look: 't', element: 'fire', arm: 1, dmg: 2 }); run(w, 1.3); expect(c.hp, `Richtung ${k}`).toBeGreaterThanOrEqual(h - 1); }
  });
  it('teleportiert nach, wenn er abgehängt wird', () => { const { w, p, c } = duo('c_hunter'); for (let z = 0; z < w.map.h; z++) w.map.solid[z * w.map.w + 110] = w.map.solid[z * w.map.w + 111] = w.map.solid[z * w.map.w + 112] = z > 30 && z < 40 ? 0 : 1; p.x = 111.5; p.z = 35; run(w, 5); expect(dist(c.x, c.z, p.x, p.z)).toBeLessThan(5); });
  it('kommt auf kurzer Strecke durch ein geschlossenes Tor nach und rettet auch dort', () => { for (const down of [false, true]) { const { w, p, c } = duo('c_guardian'); w.state.gates.push({ id: 999, x: 40, z: 40, rot: 0, len: 40, closed: true, look: 'portcullis' }); p.x = 40; p.z = 44; c.x = 40; c.z = 36; if (down) w.damage(null, p, { amount: 1e6, flat: true, element: 'physical' }); run(w, down ? 9 : 4); expect(c.z).toBeGreaterThan(40); if (down) expect(p.downed).toBe(false); } });
  it('rettet auch mitten in einer Gruppe', () => { let ok = 0; for (const [i, id] of COMPANION_IDS.entries()) { const { w, p, c } = duo(id); for (let k = 0; k < 4; k++) w.spawnEnemy('lost', 38 + k, 38, { level: 3 }).mem.alert = true; run(w, 2 + i * 0.3); w.damage(null, p, { amount: 1e6, flat: true, element: 'physical' }); if (run(w, 20).some((e) => e.type === 'revived' && e.byId === c.id)) ok++; } expect(ok).toBeGreaterThanOrEqual(3); });
  it('weckt keine schlafenden Gruppen', () => { const { w, p } = duo('c_hunter', 18); const e = w.spawnEnemy('lost', 40, 19); input(w, p.id, { targetId: e.id }); run(w, 6); expect(e.hp).toBe(e.stats.maxHp); });
  it('unterstützt das Ziel des Spielers', () => { const { w, p, c } = duo('c_hunter'), a = w.spawnEnemy('colossus', 36, 36), b = w.spawnEnemy('colossus', 46, 36); a.mem.alert = b.mem.alert = true; p.stats.maxHp = p.hp = 1e6; input(w, p.id, { targetId: b.id }); run(w, 6); expect(b.stats.maxHp - b.hp).toBeGreaterThan((a.stats.maxHp - a.hp) * 3); expect(c.mem.target).toBe(b.id); });
  it('Renn markiert das gefährlichste Ziel, nicht das nächste', () => { const { w, p } = duo('c_hunter'), a = w.spawnEnemy('lost', 40, 41), b = w.spawnEnemy('colossus', 40, 37, { elite: ['swift'] }); p.stats.maxHp = p.hp = 1e6; for (const e of [a, b]) { e.stats.maxHp = e.hp = 1e6; e.mem.alert = true; } let on = 0; for (let i = 0; i < 1800; i++) { w.step(); for (const e of w.drain()) if (e.type === 'status' && e.on && e.status === 'mark') { expect(e.actorId).toBe(b.id); on++; } } expect(on).toBeGreaterThan(1); });
  it('wächst mit der Ausrüstung des Spielers, nicht mit seiner Klasse', () => {
    const value = (cls: 'guardian' | 'arcanist', boost: number) => { const w = arenaWorld({ seed: 4 }), p = hero(w, cls, 10, boost / gearCurve(10)), c = w.addCompanion(p.id, 'c_hunter', 10), base = c.stats.power, hp = c.stats.maxHp; run(w, 0.1); return { k: c.stats.power / base, h: c.stats.maxHp / hp, frac: c.hp / c.stats.maxHp }; };
    for (const cls of ['guardian', 'arcanist'] as const) { const bare = value(cls, 1), geared = value(cls, 2.5); expect(bare.k).toBeLessThan(1.1); expect(geared.k).toBeCloseTo(2.5, 0); expect(geared.h).toBeCloseTo(2.5, 0); expect(geared.frac).toBeCloseTo(1, 2); }
  });
  it('hebt den Spieler auch während einer Siegelmechanik zuerst auf und hält dann sein Siegel', () => {
    const { w, p, c } = duo('c_hunter'), b = w.spawnEnemy('fallen_guardian', 40, 35, { level: 5 }); b.stats.power = 0.01; c.stats.maxHp = c.hp = 1e6; run(w, 3); b.mem.next = 1e9; b.mem.introAt = -1e3; p.x = 40; p.z = 44; placeSeals(w, b, [{ x: 32, z: 35 }, { x: 48, z: 35 }], 3, 30); w.damage(null, p, { amount: 1e6, flat: true, element: 'physical' });
    const ev = run(w, 9); expect(ev.some((e) => e.type === 'revived' && e.byId === c.id)).toBe(true); p.stats.maxHp = p.hp = 1e6; const near = () => [32, 48].map((x) => dist(c.x, c.z, x, 35)); run(w, 5); expect(Math.min(...near())).toBeLessThan(1.9); const at = { x: c.x, z: c.z }; p.x = at.x < 40 ? 48 : 32; p.z = 35; const later = run(w, 6); expect(dist(c.x, c.z, at.x, at.z)).toBeLessThan(2.5); expect(later.some((e) => e.type === 'fx' && e.fx === 'companion_step')).toBe(false);
  });
  it('trägt spürbar, aber weniger als der Spieler bei', () => { for (const id of COMPANION_IDS) { let share = 0; for (const seed of [1, 2, 3]) share += fight({ region: 'valtheris', boss: true, cls: 'guardian', companion: id, seed, max: 200 }).damageShare / 3; expect(share, id).toBeGreaterThan(0.12); expect(share, id).toBeLessThan(0.5); } });
});
describe('KI: Beschwörungen', () => {
  it.each(['spirit_guard', 'lost_soul', 'shadow_clone'] as SummonId[])('%s greift an und vergeht', (id) => { const { w, p } = duo('c_healer'), e = w.spawnEnemy('colossus', 40, 38); e.mem.alert = true; const s = w.spawnSummon(id, p, p.x + 1, p.z, 6); const ev = run(w, 5); expect(ev.some((x) => x.type === 'hit' && x.srcId === s.id)).toBe(true); run(w, 1.5); expect(s.dead).toBe(true); });
});
