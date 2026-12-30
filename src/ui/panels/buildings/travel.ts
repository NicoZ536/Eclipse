/** Entscheidungshilfen der Reisekarte. Reine Funktionen. */
import { EXPEDITION_REGIONS, type RegionId } from '../../../contracts/ids';
import { wonOn } from '../../../meta/aside';
import type { ProfileSave } from '../../../contracts/meta';
import { pace } from '../../../data/pace';
import { Regions } from '../../../sim/registry';
import { num1 } from '../../core/format';

/** Ortsname in höchstens zwei möglichst gleich langen Zeilen */
export function twoLines(name: string): string[] {
  const w = name.split(' '); if (w.length < 2 || name.length < 16) return [name]; let best: string[] = [name], len = name.length;
  for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(l[0]!.length, l[1]!.length); if (m < len) { len = m; best = l; } } return best;
}

/** Einschätzung des eigenen Levels gegen das empfohlene. Mit Kapiteln steigen Helden langsamer als die Gebiete, tragen dafür bessere Beute: Gemessen gewinnen sie noch acht Level darunter meist (docs/befunde/etappe1.md). */
export function judge(own: number, need: number): { text: string; tone: 'easy' | 'fair' | 'hard' | 'deadly' } {
  const d = own - need; return d >= 4 ? { text: 'ein Spaziergang', tone: 'easy' } : d >= -1 ? { text: 'auf Augenhöhe', tone: 'fair' } : d >= (pace().chapters ? -8 : -4) ? { text: 'gewagt', tone: 'hard' } : { text: 'tödlich', tone: 'deadly' };
}
/** Auswirkungen eines Schwierigkeitsgrads in Worten */
export function difficultyNotes(d: { hp: number; dmg: number; level: number; reward: number }): string[] {
  const more = (v: number, word: string) => (v === 1 ? null : `${v > 1 ? '+' : '−'}${num1(Math.abs(v - 1) * 100)} % ${word}`), out = [more(d.hp, 'Leben'), more(d.dmg, 'Schaden'), more(d.reward, 'Beute')].filter((x): x is string => !!x);
  return out.length ? out : ['Gegner und Beute wie üblich'];
}
/** Vorauswahl: das erste offene, noch nicht bezwungene Gebiet, sonst das zuletzt geöffnete. */
export function startRegion(p: ProfileSave): RegionId {
  const open = EXPEDITION_REGIONS.filter((r) => p.story.unlockedRegions.includes(r)), fresh = open.find((r) => !!Regions.find(r)?.boss && !wonOn(p, r)); return fresh ?? open[open.length - 1] ?? EXPEDITION_REGIONS[0]!;
}
