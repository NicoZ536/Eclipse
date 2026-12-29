import './packs.all';
import './modelle.dateien';
import { expect, it } from 'vitest';
import '../src/sim/content';
import { BOSS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS, type EnemyId } from '../src/contracts/ids';
import { leaps } from './figures.uebergang.kit';

it.each(([...BOSS_IDS, ...MIDBOSS_IDS, ...MINI_BOSS_IDS] as EnemyId[]).filter((_, i) => i % 2 === 1))('%s: Zwischen zwei Handlungen springt nichts', (id) => { expect(leaps(id)).toEqual([]); }, 60_000);
