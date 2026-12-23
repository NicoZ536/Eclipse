/** Kürzel für Zwischengegner. Werte gelten für Level 1, wie bei allen Gegnern. */
import type { EnemyDef } from '../../contracts/defs';
import type { MidbossId, RegionId } from '../../contracts/ids';
export { heavy } from '../bosses/kit';
export { foe, chargeTick, halt } from '../enemies/abilities';

export const midbossDef = (id: MidbossId, region: RegionId, name: string, title: string, desc: string, family: EnemyDef['family'], o: Pick<EnemyDef, 'hp' | 'power' | 'abilities'> & Partial<EnemyDef>): EnemyDef => ({
  id, name, desc, family, role: 'boss', brain: `midboss_${id}`, armor: 25, speed: 3.2, radius: 0.75, scale: 1.5, poise: 260, xp: 150, sense: 24, keep: 1.8, cost: 40, ...o, midboss: { id, region, title, turn: 0.5 },
});
