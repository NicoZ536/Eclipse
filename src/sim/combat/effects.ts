import { FIGHT } from '../rules';
import { classKin } from '../../contracts/ids';
import type { Actor, EffectRef } from '../../contracts/sim';
import type { EffectDef } from '../../contracts/defs';
import type { ClassId } from '../../contracts/ids';
import type { World } from '../World';
import { Boons, Effects } from '../registry';
import { refreshCharges } from './charges';
import { boundStats } from '../bounds';

type Active = { def: EffectDef; value: number };
/** Grundhaltung (Haltungswert) je Klasse. */
const POISE: Record<ClassId, number> = { guardian: 100, shade: 55, arcanist: 50, soulcaller: 60 };

/** Alle aktiven Effekte eines Akteurs: Klassenmerkmal, Talente/Ausrüstung (setup.effects), Segen dieses Laufs. Gleiche IDs werden summiert. */
export function effectsOf(w: World, a: Actor): Active[] {
  if (a.mem.fx) return a.mem.fx;
  const sum = new Map<string, number>();
  const add = (l: EffectRef[]) => { for (const e of l) sum.set(e.id, (sum.get(e.id) ?? 0) + e.value); };
  if (a.setup) { add([{ id: `cls_${a.setup.classId}`, value: 1 }]); add(a.setup.effects); }
  for (const b of w.state.run.boons[a.id] ?? []) { const d = Boons.find(b.id); if (d) add(d.effects(b.rank)); }
  for (const [id, value] of [...sum]) { const g = Effects.find(id)?.grants?.(value); if (g) add(g); }
  const out: Active[] = [];
  for (const [id, value] of sum) { const def = Effects.find(id); if (def) out.push({ def, value }); }
  a.mem.fxv = sum;
  return (a.mem.fx = out);
}

/** Summierter Wert eines Effekts, 0 wenn nicht vorhanden. Damit fragen Fähigkeiten ihre Verbesserungen ab. */
export const fv = (a: Actor | null | undefined, id: string): number => a?.mem.fxv?.get(id) ?? 0;

/** Nach Änderung von setup oder Segen aufrufen. */
export function recomputeStats(w: World, a: Actor) {
  if (!a.setup) return;
  a.mem.fx = undefined;
  const s = structuredClone(a.setup.stats);
  a.stats = s;
  // Feste Zuschläge zuerst, Anteile vom fertigen Leben zuletzt: Das Ergebnis hängt nicht von der Reihenfolge der Talente ab.
  const order = (e: Active) => (e.def.id === 'st_armor_flat' ? 0 : e.def.id === 'st_hp_regen' ? 2 : 1);
  for (const e of [...effectsOf(w, a)].sort((x, y) => order(x) - order(y))) e.def.stats?.(s, e.value);
  s.critChance = Math.min(FIGHT.maxCrit, s.critChance); s.attackSpeed = Math.min(FIGHT.maxHaste, s.attackSpeed); s.cdr = Math.min(FIGHT.maxCdr, s.cdr);
  boundStats(s); // auch nach Segen: nie Leben oder Tempo null
  a.maxPoise = Math.max(1, POISE[classKin(a.setup.classId)] * (1 + fv(a, 'st_poise') / 100)); a.poise = Math.min(a.poise, a.maxPoise);
  a.hp = Math.min(a.hp, s.maxHp);
  refreshCharges(a);
}

type Hook = 'onHit' | 'onHurt' | 'onKill' | 'onCast' | 'onDodge' | 'onEvade' | 'onParry' | 'onBlock' | 'onHeal' | 'onSynergy';
let depth = 0;
/** Ruft einen Haken aller Effekte auf. Verschachtelung ist begrenzt, damit sich Effekte nicht endlos gegenseitig auslösen. */
export function runEffects(w: World, a: Actor, hook: Hook, extra: any) {
  if (depth > 2) return;
  depth++;
  try { for (const e of effectsOf(w, a)) (e.def[hook] as any)?.({ w, a, value: e.value, ...extra }); } finally { depth--; }
}
export function mulEffects(w: World, a: Actor, hook: 'outgoing' | 'incoming' | 'healing' | 'synergy', extra: any): number {
  let m = 1;
  for (const e of effectsOf(w, a)) { const f = e.def[hook] as any; if (f) m *= f({ w, a, value: e.value, ...extra }); }
  return m;
}
export function critBonus(w: World, a: Actor, target: Actor, element: string): number {
  let c = 0;
  for (const e of effectsOf(w, a)) if (e.def.crit) c += e.def.crit({ w, a, value: e.value, target, element: element as any });
  return c;
}
/** true, wenn ein Effekt den Tod abwendet. */
export function preventDeath(w: World, a: Actor, source: Actor | null): boolean {
  for (const e of effectsOf(w, a)) if (e.def.onLethal?.({ w, a, value: e.value, source })) return true;
  return false;
}
export function updateEffects(w: World, dt: number) {
  for (const a of w.state.actors) if (a.setup && !a.dead && !a.downed) for (const e of effectsOf(w, a)) e.def.onTick?.({ w, a, value: e.value }, dt);
}
/** Gewährt einen Segen oder erhöht seinen Rang (bis maxRank). */
export function grantBoon(w: World, playerId: number, id: string) {
  const a = w.actor(playerId), d = Boons.find(id); if (!a || !d) return;
  const l = (w.state.run.boons[playerId] ??= []);
  let cur = l.find((b) => b.id === id);
  if (!cur) l.push((cur = { id, rank: 1 })); else if (cur.rank < d.maxRank) cur.rank++;
  const frac = a.hp / a.stats.maxHp;
  recomputeStats(w, a);
  if (!a.downed && !a.dead) a.hp = a.stats.maxHp * frac;
  w.emit({ type: 'boon', playerId, boon: { id, rank: cur.rank } });
}
