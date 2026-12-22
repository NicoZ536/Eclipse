/** Die zugesagten Builds: mit 29 Talentpunkten über die echte Lernfunktion erreichbar und im Kampf messbar. */
import { describe, expect, it } from 'vitest';
import type { ClassId } from '../src/contracts/ids';
import type { EffectRef } from '../src/contracts/sim';
import { Specs, Talents } from '../src/sim/registry';
import { learnTalent } from '../src/meta/actions';
import { newCharacter, newProfile } from '../src/meta/profile';
import { arena, cast, foe } from './combat.kit';
import { dps, type Setup } from './combat.bot';

const POINTS = 29; // Level 30
/** Lernt den ganzen Baum einer Spezialisierung von oben nach unten. */
function learn(cls: ClassId, spec: string) {
  const p = newProfile(),
    c = newCharacter('Test', cls);
  c.level = 30;
  c.talentPoints = POINTS;
  const tree = Talents.all()
    .filter((t) => t.spec === spec)
    .sort((a, b) => a.row - b.row || a.col - b.col);
  for (const t of tree)
    for (let r = 0; r < t.maxRank; r++) {
      const res = learnTalent(t.id)(p, c);
      expect(res.ok, `${t.name}: ${res.message}`).toBe(true);
    }
  return tree.flatMap((t): EffectRef[] => t.effects(c.talents[t.id] ?? 0));
}
const gain = (s: Setup, effects: EffectRef[], n: number) => dps({ ...s, effects }, n, 40) / dps(s, n, 40);

describe('Builds', () => {
  it('jeder Baum ist mit 29 Punkten samt Schlüsseltalent voll erlernbar', () => {
    for (const s of Specs.all()) expect(learn(s.classId, s.id).length, s.name).toBeGreaterThan(9);
  });

  const damage: [string, Setup, string][] = [
    ['Krit-Schattenläufer', { cls: 'shade' }, 's_klinge'],
    ['Gift-Schattenläufer', { cls: 'shade', abilities: ['venom_fan', 'deathblades', 'shadow_snare', 'markprey'] }, 's_gift'],
    ['offensiver Wächter', { cls: 'guardian', weapon: 'greatsword' }, 'g_zorn'],
    ['Feuer-Arkanist', { cls: 'arcanist', abilities: ['flame_circle', 'starfall', 'arcane_missiles', 'chain_lightning'] }, 'a_glut'],
    ['Beschwörer', { cls: 'soulcaller', weapon: 'totem' }, 'c_rufer'],
  ];
  for (const [name, s, spec] of damage)
    it(`${name}: deutlich mehr Schaden, aber nicht über das Doppelte`, () => {
      const g = (gain(s, learn(s.cls, spec), 1) + gain(s, learn(s.cls, spec), 4)) / 2;
      expect(g, name).toBeGreaterThan(1.25);
      expect(g, name).toBeLessThan(2);
    });
  it('Frost-Arkanist: mehr Schaden und längeres Einfrieren', () => {
    const fx = learn('arcanist', 'a_frost'),
      s: Setup = { cls: 'arcanist', abilities: ['frost_nova', 'arcane_missiles', 'void_rift', 'phase_step'], ultimate: 'absolute_zero' };
    expect((gain(s, fx, 1) + gain(s, fx, 4)) / 2).toBeGreaterThan(1.15);
    const frozen = (effects: EffectRef[]) => {
      const { w, p } = arena('arcanist', { effects }),
        e = foe(w, p, 2);
      cast(w, p, 'frost_nova', e, 0.3);
      return e.statuses.find((x) => x.id === 'freeze')!.dur;
    };
    expect(frozen(fx)).toBeGreaterThan(frozen([]));
  });
  it('defensiver Wächter: hält deutlich mehr aus', () => {
    const lost = (effects: EffectRef[]) => {
      const { w, p } = arena('guardian', { effects }),
        e = foe(w, p, 2);
      let sum = 0;
      for (let i = 0; i < 20; i++) {
        p.hp = p.stats.maxHp * 0.6;
        const h = p.hp + p.shield;
        if (i % 10 === 0) cast(w, p, 'unyielding', p, 0.2);
        w.damage(e, p, { amount: 40, flat: true, element: 'physical' });
        sum += Math.max(0, h - p.hp - p.shield) / p.stats.maxHp;
        for (let k = 0; k < 30; k++) w.step();
      }
      return sum;
    };
    expect(lost(learn('guardian', 'g_bollwerk'))).toBeLessThan(lost([]) * 0.75);
  });
  it('Unterstützer: heilt das Duo deutlich stärker', () => {
    const healed = (effects: EffectRef[]) => {
      const { w, p } = arena('soulcaller', { effects }),
        b = w.addCompanion(p.id, 'c_guardian', 1);
      const total = () => p.hp + p.shield + b.hp + b.shield;
      p.stats.hpRegen = b.stats.hpRegen = 0;
      p.hp = p.stats.maxHp * 0.3;
      b.hp = b.stats.maxHp * 0.1;
      const before = total();
      cast(w, p, 'life_return', b, 0.5);
      return total() - before;
    };
    expect(healed(learn('soulcaller', 'c_hueter'))).toBeGreaterThan(healed([]) * 1.5);
  });
});
