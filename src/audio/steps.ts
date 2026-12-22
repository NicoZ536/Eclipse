import { GROUND } from '../contracts/ids';
import type { Actor, LevelMap } from '../contracts/sim';
import { PRIO, type Cue } from './player';

const BY_GROUND: Record<number, string> = {
  [GROUND.path]: 'step', [GROUND.dirt]: 'step', [GROUND.grass]: 'step_grass', [GROUND.moss]: 'step_grass', [GROUND.stone]: 'step_stone', [GROUND.tile]: 'step_stone',
  [GROUND.shallow]: 'step_water', [GROUND.ash]: 'step_ash', [GROUND.ember]: 'step_ash', [GROUND.corrupted]: 'step_ash', [GROUND.wood]: 'step_wood',
};
export const STEP_SOUNDS = [...new Set(Object.values(BY_GROUND))];
export function stepSound(map: Pick<LevelMap, 'w' | 'ground'> | undefined, x: number, z: number): string {
  const g = map?.ground?.[Math.floor(z) * map.w + Math.floor(x)]; return g === undefined ? 'step' : BY_GROUND[g] ?? 'step';
}
/** Schritte aus der wirklich zurückgelegten Strecke: vx/vz bleiben in der Pause und an Wänden stehen. */
export class Steps {
  private pos: { x: number; z: number } | null = null; private left = 0;
  reset() { this.pos = null; }
  update(a: Actor, map: LevelMap | undefined): Cue | null {
    const p = this.pos, d = p ? Math.hypot(a.x - p.x, a.z - p.z) : 0; this.pos = { x: a.x, z: a.z };
    if (!d || d > 2 || a.action || Math.hypot(a.vx, a.vz) <= 1.5 || (this.left -= d) > 0) return null;
    this.left = 2.1; return { name: stepSound(map, a.x, a.z), vol: 1, prio: PRIO.back, fallback: 'step' };
  }
}
