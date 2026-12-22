import { GROUND } from '../contracts/ids';
import type { Actor, LevelMap } from '../contracts/sim';
import { PRIO, type Cue } from './desk';

const BY_GROUND: Record<number, string> = {
  [GROUND.path]: 'foot_dirt', [GROUND.dirt]: 'foot_dirt', [GROUND.grass]: 'foot_grass', [GROUND.moss]: 'foot_grass', [GROUND.stone]: 'foot_stone', [GROUND.tile]: 'foot_tile',
  [GROUND.shallow]: 'step_water', [GROUND.ash]: 'step_ash', [GROUND.ember]: 'step_ash', [GROUND.corrupted]: 'foot_crystal', [GROUND.wood]: 'foot_wood',
};
export const STEP_SOUNDS = [...new Set(Object.values(BY_GROUND))];
export function stepSound(map: Pick<LevelMap, 'w' | 'ground'> | undefined, x: number, z: number): string {
  const g = map?.ground?.[Math.floor(z) * map.w + Math.floor(x)]; return g === undefined ? 'foot_dirt' : BY_GROUND[g] ?? 'foot_dirt';
}
/** Strecke je Fuß in m: gehen und laufen, rasch laufen, sprinten. Passt zu den Füßen der Figuren. */
export const strideOf = (speed: number, sprint = false) => (sprint ? 1.7 : speed <= 5.2 ? 1.45 : 1.55);
/** Schritte aus der wirklich zurückgelegten Strecke: vx/vz bleiben in der Pause und an Wänden stehen. */
export class Steps {
  private pos: { x: number; z: number } | null = null; private left = 0;
  reset() { this.pos = null; }
  update(a: Actor, map: LevelMap | undefined): Cue | null {
    const p = this.pos, d = p ? Math.hypot(a.x - p.x, a.z - p.z) : 0; this.pos = { x: a.x, z: a.z };
    if (!d || d > 2 || a.action || Math.hypot(a.vx, a.vz) <= 1.5 || (this.left -= d) > 0) return null;
    this.left = Math.max(0, this.left + strideOf(Math.hypot(a.vx, a.vz), a.anim?.clip === 'sprint')); return { name: stepSound(map, a.x, a.z), bus: 'own', prio: PRIO.back, send: 0.6, fallback: 'step' };
  }
}
