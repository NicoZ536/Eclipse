import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { BossId, ClassId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { Enemies } from '../src/sim/registry';
import { angleTo, dist } from '../src/core/math';
import { bowls, setBowl, stageOf } from '../src/sim/world/cold';
import { needed } from '../src/sim/ai/bosses/frost_nurse';
import { arenaWorld, drive, hero } from './ai.bot';
import { input, run } from './helpers';

const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], SIZES = [1, 2, 3, 4];
/** Spielt den Kampf mit Bots; beim Wiegenlied und im Sturm laufen sie zu den Schalen und zünden sie an. */
function battle(id: BossId, n: number, seed: number, o: { max?: number; light?: boolean; classes?: ClassId[] } = {}) {
  const w = arenaWorld({ region: 'frostcrown', seed, r: 17 }), team = (o.classes ?? ALL).slice(0, n).map((c) => hero(w, c, 19)); if (n === 1) w.addCompanion(team[0]!.id, 'c_healer', 19);
  const b = w.spawnEnemy(id, 40, 31, { level: 19, roomId: 0 }); if (id === 'frost_nurse') w.state.run.bossId = b.id; const casts = new Set<string>(), phases: number[] = []; let t = 0, downs = 0, songs = 0, broken = 0, was = false; const lit = new Map<number, number>();
  for (; t < (o.max ?? 480) && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    team.forEach((h, k) => { if (!w.actor(h.id)) return; drive(w, h, { seed: seed + k * 50, orders: !b.mem.song }); if (o.light === false || !w.isAlive(h)) return;
      const cold = bowls(w).filter((i) => i.state === 0), song = !!b.mem.song, storm = !!b.mem.storm; if (!(song || (storm && !bowls(w).some((i) => i.state === 1)) || (!b.action && k === 0 && bowls(w).every((i) => i.state === 0)))) return; if (!cold.length) return;
      const mine = [...cold].sort((p, q) => dist(p.x, p.z, h.x, h.z) - dist(q.x, q.z, h.x, h.z)).find((i) => song ? !team.some((o2, j) => j < k && lit.get(o2.id) === i.id) : true) ?? cold[0]!; lit.set(h.id, mine.id);
      if (dist(mine.x, mine.z, h.x, h.z) > 1.5) { const an = angleTo(h.x, h.z, mine.x, mine.z), inp = w.inputs.get(h.id)!; if (!(inp.buttons & 4)) input(w, h.id, { mx: Math.sin(an), mz: Math.cos(an) }); } else input(w, h.id, { buttons: 512 }); });
    w.step(); if (b.mem.song && !was) songs++; if (was && !b.mem.song && b.action?.id === 'stagger') broken++; was = !!b.mem.song;
    for (const e of w.drain()) { if (e.type === 'cast' && e.phase === 'active' || e.type === 'cast' && e.ability === 'ed_lullaby') casts.add(e.ability); if (e.type === 'bossPhase') phases.push(e.phase); if (e.type === 'downed') downs++; }
  }
  return { w, b, t, won: b.dead, casts, phases, downs, songs, broken, team };
}
const toPhase = (w: World, b: Actor, phase: number) => { for (let k = b.boss!.phase + 1; k <= phase; k++) { b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); run(w, 3.6); } };

describe.each(SIZES)('Edda zu %i', (n) => {
  const fights = [1, 2, 3].map((s) => battle('frost_nurse', n, s));
  it('fällt meist, nach allen Phasen, in vernünftiger Zeit', () => {
    console.log('Edda', n, fights.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)}s Stürze ${f.downs} Lieder ${f.broken}/${f.songs}`).join(' | '));
    const won = fights.filter((f) => f.won); expect(won.length).toBeGreaterThanOrEqual(2); for (const f of won) { expect(f.phases).toEqual([2, 3]); expect(f.t).toBeGreaterThan(90); expect(f.t).toBeLessThan(330); }
  });
  it('Wiegenlied: endet, sobald genug Feuer zugleich brennen', () => {
    const w = arenaWorld({ region: 'frostcrown', r: 17 }), team = ALL.slice(0, n).map((c) => hero(w, c, 19)); for (const h of team) h.stats.maxHp = h.hp = 1e6; const b = w.spawnEnemy('frost_nurse', 40, 31, { level: 19 }); w.state.run.bossId = b.id; run(w, 3); toPhase(w, b, 3);
    for (let i = 0; i < 20 * 60 && !b.mem.song; i++) w.step(); expect(b.mem.song).toBeTruthy(); expect(bowls(w)).toHaveLength(4); expect(bowls(w).every((i) => i.state === 0)).toBe(true); expect(w.damage(team[0]!, b, { amount: 5, element: 'physical' })).toBe(0);
    const k = needed(w); expect(k).toBe([2, 3, 4, 4][n - 1]); for (const i of bowls(w).slice(0, k - 1)) setBowl(w, i, true); run(w, 0.5); expect(b.action?.id).toBe('ed_lullaby'); setBowl(w, bowls(w)[k - 1]!, true); run(w, 0.1); expect(b.action?.id).toBe('stagger'); expect(w.has(b, 'invulnerable')).toBe(false);
  });
});
describe('Edda', () => {
  it('Wiegenlied: ohne Feuer trifft die Kälte alle hart, tötet aber niemanden allein', () => {
    const w = arenaWorld({ region: 'frostcrown', r: 17 }), team = ALL.slice(0, 2).map((c) => hero(w, c, 19)), b = w.spawnEnemy('frost_nurse', 40, 31, { level: 19 }); w.state.run.bossId = b.id; run(w, 3); for (let k = 2; k <= 3; k++) { for (const h of team) h.hp = h.stats.maxHp; b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); run(w, 3.6); }
    for (let i = 0; i < 25 * 60 && b.action?.id !== 'ed_lullaby'; i++) { for (const h of team) h.hp = h.stats.maxHp; w.step(); } for (let i = 0; i < 18 * 60 && b.action?.id === 'ed_lullaby' && b.action.phase === 'windup'; i++) { for (const h of team) h.hp = h.stats.maxHp; w.state.zones = []; w.step(); }
    run(w, 0.1); for (const h of team) { expect(h.downed).toBe(false); expect(h.hp).toBeLessThan(h.stats.maxHp * 0.62); expect(stageOf(h)).toBe(5); }
  });
  it('setzt alles ein, was sie kann, und räumt am Ende auf', () => {
    const l = [battle('frost_nurse', 2, 5), battle('frost_nurse', 2, 6), battle('frost_nurse', 1, 7)], used = new Set(l.flatMap((f) => [...f.casts])); for (const a of Enemies.get('frost_nurse').abilities) expect([...used], a).toContain(a);
    for (const f of l.filter((x) => x.won)) { run(f.w, 0.1); expect(f.w.state.zones.filter((z) => z.team === 'foes')).toHaveLength(0); expect(bowls(f.w).every((i) => i.state === 1)).toBe(true); }
  });
  it('verläuft bei gleichem Startwert gleich', () => { const go = () => { const f = battle('frost_nurse', 1, 9, { max: 100 }); return f.w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]); }; expect(go()).toEqual(go()); });
  it('hält nur JSON-fähigen Zustand', () => { const { b } = battle('frost_nurse', 2, 4, { max: 150 }), { fx: _fx, ...mem } = b.mem; expect(() => JSON.stringify(mem)).not.toThrow(); });
});
describe.each(SIZES)('Halvar zu %i', (n) => {
  it('fällt schneller als ein Boss und nutzt alles', () => {
    const l = [1, 2, 3].map((s) => battle('snow_warden', n, s)); console.log('Halvar', n, l.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)}s Stürze ${f.downs}`).join(' | ')); expect(l.filter((f) => f.won).length).toBe(3);
    for (const f of l) { expect(f.phases).toEqual([2]); expect(f.t).toBeGreaterThan(35); expect(f.t).toBeLessThan(170); } const used = new Set(l.flatMap((f) => [...f.casts])); for (const a of Enemies.get('snow_warden').abilities) expect([...used], a).toContain(a);
  });
});
