import type { DifficultyId } from '../../contracts/ids';

export const DIFFICULTY: Record<DifficultyId, { name: string; hp: number; dmg: number; level: number; reward: number }> = {
  wanderer: { name: 'Wanderer', hp: 1, dmg: 1, level: 0, reward: 1 }, veteran: { name: 'Veteran', hp: 1.5, dmg: 1.35, level: 6, reward: 1.5 },
  nightmare: { name: 'Albtraum', hp: 2.3, dmg: 1.8, level: 14, reward: 2.2 }, eclipse: { name: 'Eclipse', hp: 3.4, dmg: 2.4, level: 24, reward: 3.2 },
};
