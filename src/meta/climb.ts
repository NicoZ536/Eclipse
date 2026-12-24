/** Die Kette hinauf im Spielstand: beste Höhe, Kette des Tages mit ihrem Lohn und die Zähler der Ziele. Gilt solo und im Koop gleich. */
import type { ClimbSave, ProfileSave, RunSummary } from '../contracts/meta';
import type { RunState } from '../contracts/sim';
import { CHAIN, isDay } from '../data/chain';
import { type Cost, addCost, count } from './common';

export const climbOf = (p: Pick<ProfileSave, 'story'>): ClimbSave => p.story.climb ?? { best: 0 };
/** Höhe des Tages; an jedem anderen Tag beginnt sie bei null */
export const heightOn = (p: Pick<ProfileSave, 'story'>, day: string): number => { const c = climbOf(p); return c.day === day ? c.top ?? 0 : 0; };
/** Stufen des Tageslohns, die an diesem Tag schon ausgezahlt sind */
export const paidOn = (p: Pick<ProfileSave, 'story'>, day: string): number => { const c = climbOf(p); return c.day === day ? c.paid ?? 0 : 0; };

/** Verbucht einen Aufstieg. Jede erreichte Höhe zählt, auch nach einer Niederlage; der Tageslohn kommt je Tag und Stufe einmal. */
export function bookClimb(p: ProfileSave, run: Pick<RunState, 'climb'>, victory: boolean): { climb: NonNullable<RunSummary['climb']>; gift: Cost } | null {
  const c = run.climb; if (!c || c.height <= 0) return null; const s: ClimbSave = (p.story.climb = { ...climbOf(p) }), record = c.height > s.best; let gift: Cost = {};
  if (record) s.best = c.height; count(p, 'links', c.height); if (victory && c.burdens.length > (s.load ?? 0)) s.load = c.burdens.length;
  if (c.day && isDay(c.day) && (!s.day || c.day >= s.day)) { // ein älterer Tag, etwa aus einem unterbrochenen Lauf, überschreibt den heutigen nicht
    if (s.day !== c.day) { s.day = c.day; s.top = 0; s.paid = 0; } s.top = Math.max(s.top ?? 0, c.height); const from = s.paid ?? 0, to = CHAIN.daily.filter((d) => s.top! >= d.at).length;
    for (const d of CHAIN.daily.slice(from, to)) gift = addCost(gift, d.gift); if (to > from) { if (!from) count(p, 'chain_days'); s.paid = to; }
  }
  return { climb: { height: c.height, ...(c.from ? { from: c.from } : {}), best: s.best, record, burdens: [...c.burdens], ...(c.day ? { day: c.day, top: s.day === c.day ? s.top! : c.height } : {}), ...(Object.keys(gift).length ? { gift } : {}) }, gift };
}
