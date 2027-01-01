import { expect, it } from 'vitest';
import { HintGuide, type HintSense } from '../src/ui/hud/hintlogic';
const calm: HintSense = { foeNear: false, foeAttacking: false, abilityReady: false, lowLife: false, potions: 3, interact: false, hurt: 0, partnerDown: false, ult: false, items: 0, rooms: 1, kills: 0 };
const go = (g: HintGuide, sec: number, s: HintSense) => { let id: string | null = null; for (let t = 0; t < sec; t += 0.1) id = g.step(0.1, s); return id; };
it('Der Hinweis zum Benutzen geht mit dem Ding, das er nennt, und kommt wieder, wenn er kaum zu lesen war', () => {
  const g = new HintGuide(['move']), by = { ...calm, interact: true }; expect(go(g, 2, by)).toBe('interact'); expect(g.step(0.1, calm), 'Ding fort').toBeNull(); expect(g.takeSeen()).toEqual([]);
  expect(go(g, 5, by)).toBe('interact'); expect(g.step(0.1, calm)).toBeNull(); expect(g.takeSeen(), 'lange genug gelesen').toEqual(['interact']);
});
