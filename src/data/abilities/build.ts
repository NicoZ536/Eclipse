/** Bausteine für Fähigkeitsdefinitionen. */
import type { AbilityCtx, AbilityDef, HitSpec, StatusApply } from '../../contracts/defs';
import type { Shape } from '../../contracts/sim';
import { fv } from '../../sim/combat/effects';
import { bolt, type BoltOpts } from '../../sim/combat/kit';

export type AbilityPart = Partial<AbilityDef> & Pick<AbilityDef, 'id' | 'name' | 'desc'>;
export const ability = (p: AbilityPart): AbilityDef => ({
  icon: p.id, slot: 'active', element: 'physical', cooldown: 8, energy: 25, windup: 0.16, active: 0.12, recover: 0.22, anim: 'cast', move: 0.2, range: 8, aim: 'direction', tags: [], ...p,
});
export const ultimate = (p: AbilityPart): AbilityDef => ability({ slot: 'ultimate', cooldown: 1, energy: 0, windup: 0.4, active: 0.2, recover: 0.35, armored: true, ...p });

export const circle = (r: number, offset = 0): Shape => (offset ? { k: 'circle', r, offset } : { k: 'circle', r });
export const cone = (r: number, arc: number): Shape => ({ k: 'cone', r, arc });
export const rect = (l: number, w: number, offset = 0): Shape => (offset ? { k: 'rect', l, w, offset } : { k: 'rect', l, w });
export const st = (id: StatusApply['id'], dur: number, stacks?: number, o: Partial<StatusApply> = {}): StatusApply => ({ id, dur, ...(stacks ? { stacks } : {}), ...o });

/** Geschosse aus einer Aktion heraus: übernimmt Richtung, Ziel, Schlagworte und Fähigkeits-ID. */
export const shoot = (c: AbilityCtx, o: Omit<BoltOpts, 'element'> & Partial<Pick<BoltOpts, 'element'>>) =>
  bolt(c.w, c.a, { element: c.def.element, dir: c.aim, targetId: c.target && c.target.team !== c.a.team ? c.target.id : 0, tags: c.def.tags, ability: c.def.id, ...o });

/** Führt `fn` zu festen Zeitpunkten der aktiven Phase aus (t und dt kommen aus onTick). */
export const at = (t: number, dt: number, when: number) => t >= when && t - dt < when;
/** Zählt gleichmäßig verteilte Impulse: liefert true, wenn in diesem Tick der nächste von `n` Impulsen fällig ist. */
export function pulse(c: AbilityCtx, t: number, n: number, span: number): boolean {
  const act = c.a.action!; act.hit = act.hit || 0;
  if (act.hit >= n || t < (span / n) * act.hit) return false;
  act.hit++; return true;
}
export const hit = (h: Partial<HitSpec> & Pick<HitSpec, 'shape' | 'damage'>): HitSpec => ({ at: 0.02, ...h });
/** Flächenfaktor aus `area_<id>`; deklarative `hits` berücksichtigen ihn von selbst, eigene Radien damit malnehmen. */
export const grow = (c: AbilityCtx) => 1 + fv(c.a, `area_${c.def.id}`) / 100;
