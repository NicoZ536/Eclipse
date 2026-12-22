/** Ein Mitspieler ist endgültig fort: Kommendes schrumpft auf die neue Gruppengröße. Lebende gewöhnliche Gegner bleiben, wie sie sind. */
import type { World } from '../World';
import { partyScale } from '../party';
import { shrinkFights } from './encounters';

export function rescaleParty(w: World, from: number, to: number) {
  if (w.state.run.phase !== 'active') return; shrinkFights(w, from, to); const p = partyScale(to), old = partyScale(from);
  for (const a of w.state.actors) {
    if (!a.boss || a.dead || !a.mem.partyHp) continue;
    // Der Lebensanteil bleibt, das Höchstleben gilt für die Verbliebenen. Ein Schild ist ein Anteil davon und schrumpft mit.
    const now = p.foeHp * (a.mem.introAt ? p.bossHp : 1), k = now / a.mem.partyHp, share = a.hp / a.stats.maxHp; a.mem.partyHp = now; if (k === 1) continue;
    a.stats.maxHp = Math.max(1, Math.round(a.stats.maxHp * k)); a.hp = a.hp > 0 ? Math.max(1, a.stats.maxHp * share) : a.hp; a.shield *= k; a.stats.power *= (p.foeDamage / old.foeDamage) * (a.mem.introAt ? p.bossDamage / old.bossDamage : 1);
    if (a.mem.introAt) a.mem.steady = p.bossPoise; if (a.mem.hpSeen) a.mem.hpSeen *= k;
  }
}
