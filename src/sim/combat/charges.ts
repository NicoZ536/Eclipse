/**
 * Fähigkeiten mit zwei Ladungen, die nacheinander nachladen.
 * `cooldowns[id]` sperrt wie gewohnt (keine Ladung bereit), `cooldowns[spare]` läuft, bis wieder alle Ladungen bereit sind.
 */
import type { Actor } from '../../contracts/sim';

/** Talent-Kennwert → Fähigkeit, die dadurch eine zweite Ladung erhält. */
const TWICE: Record<string, string> = { s_charges: 'shadowstrike', a_twin_step: 'phase_step' };

/** Trägt die Ladungen nach einer Neuberechnung der Werte in das Vertragsfeld ein. */
export function refreshCharges(a: Actor) {
  const found: NonNullable<Actor['charges']> = {};
  for (const flag in TWICE) if (a.mem.fxv?.get(flag)) { const id = TWICE[flag]!; found[id] = { max: 2, spare: `${id}_spare` }; }
  if (a.charges || Object.keys(found).length) a.charges = found;
}

/** Nach dem Wirken aufrufen: Die normale Abklingzeit `cd` gilt nur, wenn keine Ladung mehr übrig ist. */
export function spendCharge(a: Actor, id: string, cd: number) {
  const c = a.charges?.[id]; if (!c) return;
  const left = a.cooldowns[c.spare] ?? 0;
  if (left > 0) { a.cooldowns[id] = left; a.cooldowns[c.spare] = left + cd; } else { delete a.cooldowns[id]; a.cooldowns[c.spare] = cd; }
}

/** Für die Anzeige: bereite Ladungen und Restzeit bis zur nächsten. null = Fähigkeit ohne Ladungen. */
export function chargesOf(a: Pick<Actor, 'charges' | 'cooldowns'>, id: string): { left: number; max: number; next: number } | null {
  const c = a.charges?.[id]; if (!c) return null;
  const locked = a.cooldowns[id] ?? 0, filling = a.cooldowns[c.spare] ?? 0;
  return { left: locked > 0 ? 0 : filling > 0 ? c.max - 1 : c.max, max: c.max, next: locked || filling };
}
