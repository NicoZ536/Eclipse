import { storyDone } from './aside';
import type { CharacterSave, MetaAction, ProfileSave } from '../contracts/meta';
import { GOALS, GOAL_CATEGORY_NAME, type GoalDef } from '../data/goals';
import { costText, grant } from './common';

/** Verbucht neu erreichte Ziele samt Belohnung. Liefert die erreichten Ziele; mehrfacher Aufruf zahlt nie doppelt. */
export function settleGoals(p: ProfileSave, c: CharacterSave): GoalDef[] {
  const out: GoalDef[] = [];
  for (const g of GOALS) if (!p.story.goals.includes(g.id) && g.progress(p, c) >= g.target) { p.story.goals.push(g.id); grant(p, g.reward); out.push(g); }
  return out;
}
export interface GoalEntry { id: string; name: string; desc: string; icon: string; category: GoalDef['category']; categoryName: string; progress: number; target: number; done: boolean; reward: string }
/** Liste für die Zielansicht; Fortschritt ist auf den Zielwert begrenzt. */
export const goalList = (p: ProfileSave, c: CharacterSave): GoalEntry[] => GOALS.filter((g) => !g.late || storyDone(p) || p.story.goals.includes(g.id) || g.progress(p, c) > 0).map((g) => { const done = p.story.goals.includes(g.id); return { id: g.id, name: g.name, desc: g.desc, icon: g.icon, category: g.category, categoryName: GOAL_CATEGORY_NAME[g.category], target: g.target, progress: done ? g.target : Math.min(g.target, Math.floor(g.progress(p, c))), done, reward: costText(g.reward) }; });
/** Umhüllt eine Aktion: Nach Erfolg werden erreichte Ziele verbucht und in der Meldung genannt. */
export const withGoals = <A extends unknown[]>(make: (...args: A) => MetaAction) => (...args: A): MetaAction => (p, c) => {
  const r = make(...args)(p, c); if (!r.ok) return r; const g = settleGoals(p, c);
  return g.length ? { ok: true, message: [r.message, ...g.map((x) => `Ziel erreicht: ${x.name}`)].filter(Boolean).join(' · ') } : r;
};
