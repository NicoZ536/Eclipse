/** Beitritt mitten in der Mission: Ruhe, Platz, Umrechnung, Ausgleich; gleiche Klassen mehrfach. */
import { describe, expect, it } from 'vitest';
import { dist } from '../src/core/math';
import { COMPANION_IDS, type ClassId, type EnemyId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { dealDamage } from '../src/sim/combat/damage';
import { gaveStatus } from '../src/sim/combat/status';
import { isFree, pathClear } from '../src/sim/movement';
import { partyScale } from '../src/sim/party';
import { fightsOf } from '../src/sim/world/encounters';
import { joinClosed, quiet, unrest } from '../src/sim/world/quiet';
import { arenaWorld, hero } from './ai.bot';
import { run, setupFor, spec, world } from './helpers';

const FOE: EnemyId = 'lost';
function still() { const { w, p } = world({ empty: true }); p.stats.maxHp = p.hp = 1e7; return { w, p }; }

describe('Ruhe', () => {
  it('herrscht, wenn niemand Lebendes in Sicht ist, und endet, sobald einer kommt', () => {
    const { w, p } = still(); run(w, 0.2); expect(unrest(w)).toBeNull();
    const a = w.spawnEnemy(FOE, p.x + 10, p.z)!; expect(unrest(w)).toBe('foes'); a.x = p.x + 40; expect(quiet(w)).toBe(true); a.x = p.x + 5; a.dead = true; expect(quiet(w)).toBe(true);
  });
  it('wartet auf Liegende und ist nach dem Boss für immer vorbei', () => {
    const { w } = still(), m = w.addPlayer(setupFor('shade')); m.downed = true; expect(unrest(w)).toBe('fallen'); m.downed = false; m.dead = true; expect(unrest(w)).toBeNull();
    w.state.run.bossDown = true; expect(joinClosed(w)).toBe(true); expect(quiet(w)).toBe(false);
  });
  it('lässt sich von einem festsitzenden Nachzügler nicht ewig aufhalten, von einem schlafenden Gegner schon', () => {
    const { w, p } = still(), a = w.spawnEnemy(FOE, p.x + 14, p.z)!, hold = (sec: number, alert: boolean) => { for (let i = 0; i < sec * 60; i++) { a.x = a.px = p.x + 14; a.z = a.pz = p.z; a.mem.alert = alert; w.step(); w.drain(); } a.mem.alert = alert; };
    hold(8, true); expect(unrest(w)).toBe('foes'); hold(12, true); expect(unrest(w)).toBeNull(); a.hp -= 1; hold(1, true); expect(unrest(w)).toBe('foes'); hold(22, false); expect(unrest(w)).toBe('foes');
  });
});

describe('Beitritt', () => {
  it('stellt den Neuen frei und erreichbar neben den Einladenden, mit vollem Leben, und der Begleiter geht', () => {
    for (const region of ['woods', 'ashlands', 'valtheris'] as const) {
      const w = new World(spec(region, 9)), p = w.addPlayer(setupFor('guardian')); w.addCompanion(p.id, COMPANION_IDS[0]!, 5); w.step(); w.drain();
      const l = [0, 1, 2].map((t) => w.join(setupFor('arcanist'), p.id, t as 0 | 1 | 2)); expect(w.state.actors.filter((x) => x.kind === 'companion')).toHaveLength(0); expect(l.map((a) => a.tint ?? 0)).toEqual([0, 1, 2]);
      for (const [i, a] of l.entries()) { const d = dist(a.x, a.z, p.x, p.z); expect(d).toBeGreaterThan(0.8); expect(d).toBeLessThan(2.5); expect(isFree(w, a.x, a.z, a.radius)).toBe(true); expect(pathClear(w, p.x, p.z, a.x, a.z)).toBe(true); expect(a.hp).toBe(a.stats.maxHp); for (const b of l.slice(i + 1)) expect(dist(a.x, a.z, b.x, b.z)).toBeGreaterThan(0.6); }
    }
  });
  it('rechnet entfernte Gegner mit gleichem Lebensanteil um und lässt kommende Wellen wachsen', () => {
    const { w, p } = still(), a = w.spawnEnemy(FOE, p.x + 40, p.z)!; w.step(); w.drain(); const max = a.stats.maxHp, pow = a.stats.power, one = partyScale(1), two = partyScale(2); a.hp = max / 2;
    const f = { roomId: -1, waves: [[], Array.from({ length: 6 }, () => ({ id: FOE }))], wave: 1, waiting: [], active: false, done: false }; fightsOf(w).push(f as never);
    w.join(setupFor('shade'), p.id); expect(a.stats.maxHp / max).toBeCloseTo(two.foeHp / one.foeHp, 1); expect(a.hp / a.stats.maxHp).toBeCloseTo(0.5, 2); expect(a.stats.power / pow).toBeCloseTo(two.foeDamage / one.foeDamage, 3);
    expect(f.waves[1]!.length).toBe(Math.min(two.maxWave, Math.round((6 * two.waveBudget) / one.waveBudget)));
  });
  it('bietet für je zwei Segen des Einladenden einen, höchstens drei', () => {
    for (const [have, want] of [[0, 0], [1, 0], [2, 1], [5, 2], [9, 3]] as const) {
      const { w, p } = still(); w.state.run.boons[p.id] = Array.from({ length: have }, (_, i) => ({ id: `x_${i}`, rank: 1 })) as never; w.step(); w.drain(); const a = w.join(setupFor('shade'), p.id); let n = 0;
      for (let i = 0; i < 120; i++) { w.step(); for (const e of w.drain()) if (e.type === 'dialog' && e.playerId === a.id) { n++; w.command(a.id, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.options[0]!.id }); } }
      expect(n).toBe(want); expect((w.state.run.boons[a.id] ?? []).reduce((s, b) => s + b.rank, 0)).toBe(want);
    }
  });
});

describe('Gleiche Klasse mehrfach', () => {
  const pair = (cls: ClassId) => { const w = arenaWorld({ r: 14 }), a = hero(w, cls, 10), b = hero(w, cls, 10), t = w.spawnEnemy(FOE, a.x + 3, a.z)!; t.stats.maxHp = t.hp = 1e7; w.drain(); return { w, a, b, t }; };
  const overload = (w: World) => w.drain().filter((x) => x.type === 'synergy' && x.id === 'overload');
  it('zwei Schatten: Jeder gilt weiter als Urheber seines Gifts, auch wenn der andere nachlegt', () => {
    const { w, a, b, t } = pair('shade'); w.status(t, 'poison', 6, { stacks: 2, src: a }); w.status(t, 'poison', 6, { stacks: 1, src: b }); expect(gaveStatus(w, t, 'poison', a.id)).toBe(true); expect(gaveStatus(w, t, 'poison', b.id)).toBe(true);
  });
  it('zwei Arkanisten: Die eigene Erneuerung verdeckt die Vorbereitung des anderen nicht', () => {
    const { w, a, b, t } = pair('arcanist'); w.status(t, 'shock', 8, { stacks: 1, src: a }); w.status(t, 'shock', 8, { stacks: 1, src: b }); dealDamage(w, b, t, { amount: 10, element: 'arcane' } as never); const e = overload(w); expect(e).toHaveLength(1); expect(e[0]).toMatchObject({ byId: b.id, withId: a.id });
  });
  it('allein löst dieselbe Kombination nicht aus', () => { const { w, a, t } = pair('arcanist'); w.status(t, 'shock', 8, { stacks: 1, src: a }); dealDamage(w, a, t, { amount: 10, element: 'arcane' } as never); expect(overload(w)).toHaveLength(0); });
});
