/** Schauplatzwahl mit eigenen Abschnitten (docs/MISSIONEN.md): ein Auftrag, ein Ort. Die Abschnitte entstehen hier nur zur Probe, unabhängig davon, wie weit die Gebiete gezeichnet sind. */
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import './helpers';
import type { ChapterSave } from '../src/contracts/meta';
import type { ChapterId } from '../src/contracts/ids';
import type { RunState } from '../src/contracts/sim';
import { CHAPTERS, questText, questsOf } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { bookQuest, chapterRuns, chapterView, questFor } from '../src/meta/chapters';
import { newProfile } from '../src/meta/profile';
import { Rng } from '../src/core/rng';
import { addSite, siteOf } from '../src/sim/world/gen/sites';
import { section } from '../src/sim/world/gen/sections/kit';

const shape = { w: 150, h: 130, start: 'S', marks: 'B D F', end: 'G', nodes: { S: ['start', 20, 108, 10], B: ['fight', 34, 58, 12], D: ['fight', 66, 34, 12], F: ['fight', 118, 88, 12], G: ['fight', 130, 48, 12] }, links: 'S-B B-D D-F F-G' } as const;
beforeAll(() => { usePace(true); for (const c of Object.values(CHAPTERS)) for (const q of questsOf(c)) if (!siteOf(`q_${q.id}`)) addSite(section(siteOf(q.sites[0]!)!.region, `q_${q.id}`, { ...shape, nodes: { ...shape.nodes } as never, place: `Ort von ${q.id}` })); }); afterAll(() => usePace());

describe('Eigene Abschnitte', () => {
  it.each(Object.keys(CHAPTERS) as ChapterId[])('%s: Jeder Auftrag spielt an seinem eigenen Ort, nichts wiederholt sich bald', (home) => {
    for (let seed = 0; seed < 12; seed++) {
      const p = newProfile(), rng = new Rng(seed + 1); p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; if (home === 'doors') p.story.bosses.frost_nurse = 'wanderer'; /* Linns Laterne öffnet das Kapitel der Türen */ const played: string[] = [];
      for (let i = 0; i < chapterRuns(home) - 1; i++) {
        const v = chapterView(p, home)!; expect(v.offers.length).toBeGreaterThanOrEqual(home === 'doors' ? 1 /* acht freie Aufträge für acht Läufe: zuletzt bleibt einer */ : v.step!.due || home === 'woods' || home === 'frostcrown' || home === 'lightsands' || home === 'skychain' || home === 'undercity' || home === 'morningland' ? 2 : 3) /* das erste Kapitel hat nur neun freie Aufträge, Frostkrone und Kette sieben, Wüste, Unterstadt und Land im Morgen zehn für neun Läufe */; for (const o of v.offers) { expect(o.spec.site).toBe(`q_${o.spec.id}`); expect(o.spec.long).toBeUndefined(); expect(o.place).toBe(siteOf(o.spec.site)!.place); expect(o.region).toBe(siteOf(o.spec.site)!.region); }
        const main = v.offers.filter((o) => !o.extra), q = rng.pick(main).spec; if (q.step === 'free') expect(played.slice(-6), `${home} ${seed}`).not.toContain(q.id); if (played.length) expect(questText(played.at(-1)!)!.kind).not.toBe(q.kind);
        played.push(q.id); bookQuest(p, { regionId: q.chapter ? siteOf(q.site)!.region : home, quest: { ...q, need: 3, done: 3, complete: true, marks: [], what: '' } } as unknown as RunState, { lost: false, before: false });
      }
      expect(chapterView(p, home)!.step!.id).toBe(CHAPTERS[home]!.boss.id);
    }
  });
  it('alte Spielstände laden weiter: Ausschnitte im Verlauf stören nicht, und ihr Auftrag bleibt spielbar', () => {
    const p = newProfile(), log = [{ id: 'woods_flour', site: 'w_see' }, { id: 'woods_scouts', site: 'w_bach' }], old: ChapterSave = { stage: 1, free: 1, have: 0, fails: 0, n: 3, log }; p.story.chapters = { woods: old };
    const v = chapterView(p, 'woods')!; expect(v).toMatchObject({ stage: 1, free: 1 }); expect(v.offers.length).toBeGreaterThanOrEqual(2); expect(v.offers.every((o) => o.spec.site.startsWith('q_'))).toBe(true); expect(v.offers.some((o) => ['woods_flour', 'woods_scouts'].includes(o.spec.id)), 'eben erst gespielt').toBe(false); expect(questFor(p, 'woods', 'wanderer')!.site).toMatch(/^q_/);
    for (const c of Object.values(CHAPTERS)) for (const q of questsOf(c)) for (const s of q.sites) expect(siteOf(s), s).toBeTruthy(); // alte Kennungen bleiben gültig
  });
});
