import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { FormulaFault, delta, evaluate, fitTo } from '../src/editor/modules/balance/formula';
import { type FightPlan, fight } from '../src/editor/modules/balance/game/fight';
import { summarize } from '../src/editor/modules/balance/fights';
import { labelOf } from '../src/editor/modules/balance/labels';
import { matches } from '../src/editor/ui/picker';

const at = (text: string, x = 100) => evaluate(text, { x, original: 80, n: 3, other: (p) => ({ hp: 50, 'hits.0.damage': 2 })[p] });
describe('Formeln', () => {
  it('rechnet mit Wert, Original, Zeilennummer und anderen Spalten', () => { expect([at('120'), at('*1,2'), at('+10%'), at('-10%'), at('-5'), at('x-5'), at('/4'), at('original*2'), at('=[hp]*0,5+n'), at('[hits.0.damage]*3'), at('rund(x/3)'), at('min(x;20)'), at('2*(3+4)'), at('50%')]).toEqual([120, 120, 110, 90, -5, 95, 25, 160, 28, 6, 33, 20, 14, 0.5].map((v) => expect.closeTo(v, 6))); });
  it('sagt, was nicht stimmt, und wertet nichts als Programm aus', () => { for (const t of ['', '1+', 'alert(1)', '[weg]', 'x x', '(1', '1/0', 'constructor(1)', 'rund 3']) expect(() => at(t), t).toThrow(FormulaFault); });
  it('hält Grenzen und Stellen ein', () => { expect(fitTo(7.6, { min: 1, max: 5, int: true })).toBe(5); expect(fitTo(0.1 + 0.2, { min: 0, max: 1, int: false })).toBe(0.3); expect(delta(120, 100)).toBe('+20 %'); expect(delta(50, 100)).toBe('−50 %'); expect(labelOf('hits.0.damage')).toBe('Treffer 1 · Schaden'); });
});
describe('Kampfrechnung', () => {
  const plan: FightPlan = { cls: 'guardian', level: 4, difficulty: 'wanderer', region: 'woods', foes: [{ id: 'lost', n: 3 }], companion: null, heroes: 1, gear: 1, skill: 'normal', limit: 120 };
  it('ist wiederholbar, und der Bot gewinnt leichte Kämpfe', () => { const l = [1, 2, 3].map((s) => fight(plan, s)); expect(fight(plan, 1)).toEqual(l[0]); expect(l.filter((r) => r.won).length).toBeGreaterThan(1); expect(l.every((r) => r.dps > 5)).toBe(true); const s = summarize(l); expect(s.n).toBe(3); expect(s.time).toBeGreaterThan(2); });
  it('schwerere Gegner dauern länger', () => { const time = (difficulty: FightPlan['difficulty']) => summarize([1, 2, 3, 4].map((s) => fight({ ...plan, difficulty, gear: 3 }, s))).time ?? 999; expect(time('eclipse')).toBeGreaterThan(time('wanderer')); });
  it('fasst auch lauter Niederlagen zusammen', () => { expect(summarize([{ won: false, time: 9, dps: 1, downs: 1, left: 0, taken: 5 }])).toMatchObject({ wins: 0, time: null }); });
});
describe('Auswahlsuche', () => { it('findet über Name, Gruppe und Suchwörter, Namensanfang zuerst', () => { const l = [{ value: 'a', label: 'Tür öffnen', words: 'tor' }, { value: 'b', label: 'Torwart' }, { value: 'c', label: 'Klang' }]; expect(matches(l, 'tor').map((x) => x.value)).toEqual(['b', 'a']); expect(matches(l, '')).toHaveLength(3); expect(matches(l, 'xyz')).toEqual([]); }); });
