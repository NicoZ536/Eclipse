/** Laufgebundene Effekte aus Schreinen, Ereignissen und Rast. Werte gelten bis zum Laufende. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Effects, reg } from '../registry';
import { recomputeStats } from '../combat/effects';

reg(Effects,
  { id: 'w_might', stats: (s, v) => { s.power *= 1 + v; } }, { id: 'w_swift', stats: (s, v) => { s.moveSpeed *= 1 + v * 0.6; s.attackSpeed *= 1 + v; } },
  { id: 'w_ward', stats: (s, v) => { s.armor *= 1 + v * 2; s.resist = Math.min(0.75, s.resist + v * 0.5); } }, { id: 'w_soul', stats: (s, v) => { s.energyRegen *= 1 + v * 1.5; s.healPower *= 1 + v; s.hpRegen += s.maxHp * v * 0.02; } },
  /** Peers Eissporen (./doors/perks) */ { id: 'w_spurs', stats: (s, v) => { s.moveSpeed *= 1 + v; } },
  { id: 'w_vigor', stats: (s, v) => { s.maxHp = Math.round(s.maxHp * (1 + v)); } }, { id: 'w_focus', stats: (s, v) => { s.critChance += v; } }, { id: 'w_haste', stats: (s, v) => { s.cdr = Math.min(0.5, s.cdr + v); } },
  // Preise
  { id: 'w_frail', stats: (s, v) => { s.maxHp = Math.max(1, Math.round(s.maxHp * (1 - Math.min(0.7, v)))); } }, { id: 'w_brittle', incoming: ({ value }) => 1 + value }, { id: 'w_weary', stats: (s, v) => { s.staminaRegen *= 1 - Math.min(0.7, v); s.energyRegen *= 1 - Math.min(0.7, v); } }, { id: 'w_dull', stats: (s, v) => { s.power *= 1 - Math.min(0.6, v); } });

export type RunEffectId = 'w_might' | 'w_spurs' | 'w_swift' | 'w_ward' | 'w_soul' | 'w_vigor' | 'w_focus' | 'w_haste' | 'w_frail' | 'w_brittle' | 'w_weary' | 'w_dull';
/** Hängt einen Laufeffekt an; gleiche IDs addieren sich. */
export function runEffect(w: World, a: Actor, id: RunEffectId, value: number) { if (!a.setup) return; const l = (a.mem.runFx ??= []) as { id: string; value: number }[]; l.push({ id, value }); attach(w, a); }
export function clearRunEffects(w: World, a: Actor, ids: RunEffectId[]) { const l = a.mem.runFx as { id: RunEffectId; value: number }[] | undefined; if (!l || !a.setup) return false; const keep = l.filter((e) => !ids.includes(e.id)), hit = keep.length < l.length; a.mem.runFx = keep; attach(w, a); return hit; }
/** Lindert Effekte um einen Anteil (Rast). Liefert true, wenn etwas zu lindern war. */
export function easeRunEffects(w: World, a: Actor, ids: RunEffectId[], factor = 0.5): boolean {
  const l = a.mem.runFx as { id: RunEffectId; value: number }[] | undefined; if (!a.setup || !l?.some((e) => ids.includes(e.id))) return false;
  a.mem.runFx = l.map((e) => (ids.includes(e.id) ? { ...e, value: e.value * factor } : e)); attach(w, a); return true;
}
/** Höchstleben zuerst: Die Lebensregeneration (w_soul) ist ein Anteil davon und darf nicht davon abhängen, was man früher gefunden hat. */
const rank = (e: { id: string }) => (e.id === 'w_vigor' || e.id === 'w_frail' ? 0 : 1);
function attach(w: World, a: Actor) {
  const base = a.setup!.effects.filter((e) => !e.id.startsWith('w_')), frac = a.hp / a.stats.maxHp;
  a.setup = { ...a.setup!, effects: [...base, ...[...((a.mem.runFx ?? []) as { id: string; value: number }[])].sort((x, y) => rank(x) - rank(y))] }; a.mem.runSetup = a.setup; recomputeStats(w, a); if (a.hp > 0) a.hp = Math.max(1, a.stats.maxHp * frac);
}
/** Ausrüstungswechsel ersetzt `setup`; Laufeffekte bleiben trotzdem bestehen. */
export function keepRunEffects(w: World) { for (const p of w.players) if (p.mem.runFx?.length && p.setup !== p.mem.runSetup) attach(w, p); }
