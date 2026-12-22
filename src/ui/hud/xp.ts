/** Erfahrung während eines Laufs. Gutgeschrieben wird sie erst nach der Heimkehr; die Anzeige rechnet voraus. */
import { MAX_LEVEL, xpForLevel } from '../../meta/actions';
import { xpBonus } from '../../meta/progress';
import type { AppApi } from '../../contracts/app';
import type { SimEvent } from '../../contracts/sim';
import { projectXp } from './logic';

export class XpTally {
  private gained: number; private start: string;
  constructor(private app: AppApi, private localId: number) { this.gained = app.session?.state.run.loot[localId]?.xp ?? 0; this.start = this.stamp(); }
  private stamp() { const c = this.app.character; return c ? `${c.level}|${c.xp}` : ''; }
  event(e: SimEvent) { if (e.type === 'reward' && e.playerId === this.localId) this.gained += e.xp; }
  /** Wird der Spielstand schon während des Laufs verbucht, gilt nur er. */
  now() { const c = this.app.character; return projectXp(c ?? { level: 1, xp: 0 }, this.stamp() === this.start ? this.gained * (1 + xpBonus(this.app.profile)) : 0, xpForLevel, MAX_LEVEL); }
}
