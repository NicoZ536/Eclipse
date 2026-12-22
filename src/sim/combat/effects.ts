import type { Actor, EffectRef } from '../../contracts/sim';
import type { EffectDef } from '../../contracts/defs';
import type { World } from '../World';
import { Boons, Effects } from '../registry';

/** Alle aktiven Effekte eines Akteurs: Talente/Ausrüstung (setup.effects) + Segen dieses Laufs. Gleiche IDs werden summiert. */
export function effectsOf(w: World, a: Actor): { def: EffectDef; value: number }[] {
  if (a.mem.fx) return a.mem.fx;
  const sum = new Map<string, number>(), add = (l: EffectRef[]) => { for (const e of l) sum.set(e.id, (sum.get(e.id) ?? 0) + e.value); };
  if (a.setup) add(a.setup.effects);
  for (const b of w.state.run.boons[a.id] ?? []) { const d = Boons.find(b.id); if (d) add(d.effects(b.rank)); }
  const out: { def: EffectDef; value: number }[] = []; for (const [id, value] of sum) { const def = Effects.find(id); if (def) out.push({ def, value }); }
  return (a.mem.fx = out);
}
/** Nach Änderung von setup oder Segen aufrufen. */
export function recomputeStats(w: World, a: Actor) { if (!a.setup) return; a.mem.fx = undefined; const s = structuredClone(a.setup.stats); a.stats = s; for (const e of effectsOf(w, a)) e.def.stats?.(s, e.value); a.hp = Math.min(a.hp, s.maxHp); }
type Hook = 'onHit' | 'onHurt' | 'onKill' | 'onCast' | 'onDodge' | 'onParry' | 'onHeal';
let depth = 0;
export function runEffects(w: World, a: Actor, hook: Hook, extra: any) {
  if (depth > 2) return; depth++;
  try { for (const e of effectsOf(w, a)) (e.def[hook] as any)?.({ w, a, value: e.value, ...extra }); } finally { depth--; }
}
export function mulEffects(w: World, a: Actor, hook: 'outgoing' | 'incoming' | 'healing', extra: any): number { let m = 1; for (const e of effectsOf(w, a)) { const f = e.def[hook] as any; if (f) m *= f({ w, a, value: e.value, ...extra }); } return m; }
export function updateEffects(w: World, dt: number) { for (const a of w.state.actors) if (a.setup && !a.dead && !a.downed) for (const e of effectsOf(w, a)) e.def.onTick?.({ w, a, value: e.value }, dt); }
export function grantBoon(w: World, playerId: number, id: string) {
  const a = w.actor(playerId), l = (w.state.run.boons[playerId] ??= []); if (!a) return; const cur = l.find((b) => b.id === id); if (cur) cur.rank++; else l.push({ id, rank: 1 });
  recomputeStats(w, a); w.emit({ type: 'boon', playerId, boon: { id, rank: cur?.rank ?? 1 } });
}
