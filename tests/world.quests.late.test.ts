/** Kapitel 4 und 5 im Lauf: jeder Schritt der Geschichte, der Wunsch und der Boss vom Aufbruch bis zum Portal. Alle Aufträge mit allen Klassen: tests/quests.play.ts */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { ClassId } from '../src/contracts/ids';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { NAMED } from '../src/sim/world/quests';
import { playRun } from './world.bot';

usePace(true); // die neue Stellung, siehe CHAPTERS_LIVE

const CLASSES: ClassId[] = ['shade', 'guardian', 'soulcaller', 'arcanist'];
describe.each(['ashlands', 'citadel'] as const)('%s', (region) => {
  const ch = CHAPTERS[region]!, steps = [...ch.stages.map((s) => ({ t: s.story, level: s.level })), { t: ch.boss, level: ch.bossLevel }, { t: ch.wish!.quest, level: ch.stages[ch.wish!.from]!.level }];
  it('jeder gejagte Gegner hat einen Namen', () => { for (const q of questsOf(ch)) if (q.kind === 'hunt') expect(NAMED[q.foe!]?.name, q.id).toBeTruthy(); });
  it.each(steps.map((s, i) => [s.t.id, s, CLASSES[i % 4]!] as const))('%s lässt sich zu Ende spielen', (_id, { t, level }, cls) => {
    const goals: string[] = []; let r!: ReturnType<typeof playRun>;
    // Gemessene Laufbahnen kommen zwei bis drei Level über dem Auftrag an, besser ausgerüstet als dieser Held. Der Bot darf fallen, aber nicht jedes Mal: Es geht darum, dass der Auftrag aufgeht.
    for (const seed of [11, 12, 13, 14, 15]) { goals.length = 0; r = playRun({ region, seed, cls, level: level + 3, boost: 1.15, maxMin: 16, quest: { id: t.id, kind: t.kind, step: 'story', stage: 0, level, site: t.sites[seed % t.sites.length]!, ...(t.foe ? { foe: t.foe } : {}) }, watch: (w) => { const o = w.state.run.objective; if (goals.at(-1) !== o) goals.push(o); } }); expect(r.stuck, t.id).toBe(''); if (r.phase === 'victory') break; }
    const q = r.w.state.run.quest!; expect(r.phase, JSON.stringify(goals)).toBe('victory'); expect(q.complete).toBe(true); expect(q.done).toBe(q.need); if (t.then) expect(goals.some((g) => g.startsWith(t.then!)), t.then).toBe(true); if (t.kind !== 'boss') expect(goals.at(-1)).toBe('Kehrt durch das Portal heim'); expect(!!r.w.state.run.bossDown).toBe(t.kind === 'boss');
  });
});
