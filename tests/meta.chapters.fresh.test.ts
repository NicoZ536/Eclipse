/** Kein Auftrag wird bis zum Boss zum zweiten Mal verlangt, und wer mitten in einem Kapitel steht, verliert durch neue Aufträge nichts. */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { ChapterSave, CharacterSave, ProfileSave } from '../src/contracts/meta';
import { EXPEDITION_REGIONS, type ChapterId, type RegionId } from '../src/contracts/ids';
import { Rng } from '../src/core/rng';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { CHAPTER_QUESTS, QUESTS_BEFORE, usePace } from '../src/data/pace';
import { bookRun, playedBefore } from './chapters.path';
import { chapterRuns, chapterView, questFlags } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { repairProfile } from '../src/meta/saving/repair';
import { Regions } from '../src/sim/registry';

usePace(true);
/** Die Türen haben kein eigenes Gebiet und eine freie Reihenfolge: Für sie prüft das stages.doorschapter.test.ts */
const REGIONS = (Object.keys(CHAPTERS) as ChapterId[]).filter((r): r is RegionId => !CHAPTERS[r]!.order), LATE = REGIONS.filter((r) => r !== 'woods');
function hero(region: RegionId, chapter?: Partial<ChapterSave>) {
  const p = newProfile(), c = newCharacter('Test', 'arcanist'), before = EXPEDITION_REGIONS.slice(0, EXPEDITION_REGIONS.indexOf(region)); p.characters.push(c); p.activeCharacter = c.id;
  for (const r of before) p.story.bosses[Regions.get(r).boss!] = 'wanderer'; p.story.unlockedRegions = [...before, region]; p.story.chapters = chapter ? { [region]: { stage: 0, free: 0, have: 0, fails: 0, n: 0, log: [], ...chapter } } : {}; return { p, c };
}
const save = (p: ProfileSave, r: RegionId) => p.story.chapters![r]!;

describe.each(REGIONS)('Kapitel %s', (region) => {
  it('bietet immer Neues an, gleich wie man wählt, scheitert oder Freiwilliges spielt; wer Neues nimmt, spielt nichts doppelt', () => {
    for (let seed = 0; seed < 60; seed++) {
      const { p, c } = hero(region), rng = new Rng(seed + 11), won = new Set<string>(), picky = seed % 2 === 0; if (seed % 4 < 3) playedBefore(p, region); const known = seed % 4 < 3; let runs = 0, extras = 0;
      for (let i = 0; i < 90 && !chapterView(p, region)!.done; i++) {
        const v = chapterView(p, region)!, main = v.offers.filter((o) => !o.extra), fresh = main.filter((o) => !won.has(o.spec.id)); expect(fresh.length, `${seed}.${i}: nur Bekanntes, ${v.offers.map((o) => o.spec.id)}`).toBeGreaterThan(0); expect(won.has(v.offers[0]!.spec.id), `${seed}.${i}: Neues steht vorn`).toBe(false);
        const more = v.offers.filter((o) => o.extra && !won.has(o.spec.id)), o = seed % 5 === 4 && more.length && rng.chance(0.5) ? rng.pick(more) : rng.pick(picky ? fresh : main), lost = seed % 3 === 1 && rng.chance(0.25); bookRun(p, c, o.region, o.spec, !lost); if (lost) continue;
        won.add(o.spec.id); runs++; if (o.extra) extras++;
      }
      expect(chapterView(p, region)!.done, `${seed}`).toBe(true); if (picky) expect(won.size, `${seed}`).toBe(runs);
      if (!extras && known && seed % 6 === 0) expect(runs, `${seed}`).toBe(chapterRuns(region)); else expect(runs - extras, `${seed}: ohne Reste früherer Kapitel oder nach Niederlagen und Wiederholungen wird weniger verlangt, nie mehr`).toBeLessThanOrEqual(chapterRuns(region));
    }
  });
});
it('ganze Geschichte: vom Waldrand bis zum Herz wird kein Auftrag zweimal verlangt, und nichts kommt aus einem Gebiet, das noch zu ist', () => {
  for (let seed = 0; seed < 25; seed++) {
    const { p, c } = hero('woods'), rng = new Rng(seed + 3), won: string[] = [];
    for (const region of REGIONS) {
      const from = won.length; if (!p.story.unlockedRegions.includes(region)) p.story.unlockedRegions.push(region);
      for (let i = 0; i < 60 && !chapterView(p, region)!.done; i++) { const main = chapterView(p, region)!.offers.filter((o) => !o.extra && !won.includes(o.spec.id)); expect(main.length, `${seed}: ${region} ${i}`).toBeGreaterThan(0); const o = seed ? rng.pick(main) : main[0]!; expect(EXPEDITION_REGIONS.indexOf(o.region)).toBeLessThanOrEqual(EXPEDITION_REGIONS.indexOf(region)); const s = bookRun(p, c, o.region, o.spec); expect(s.quest!.chapter).toBe(region); won.push(o.spec.id); }
      expect(won.length - from, `${seed}: ${region}`).toBe(chapterRuns(region));
    }
    expect(new Set(won).size).toBe(won.length);
  }
});

it('ein Wunsch, der liegen blieb, steht später wieder zur Wahl und gilt dann als erfüllt', () => {
  const { p, c } = hero('sanctum'); playedBefore(p, 'sanctum'); const old = save(p, 'valtheris'), v = CHAPTERS.valtheris!; old.log = [...v.pool, ...v.back!].map((t) => ({ id: t.id, site: `q_${t.id}` })); old.n = old.log.length; const id = v.wish!.quest.id; let done = false;
  for (let i = 0; i < 60 && !done && !chapterView(p, 'sanctum')!.done; i++) { const l = chapterView(p, 'sanctum')!.offers, o = l.find((q) => q.spec.id === id) ?? l.find((q) => q.region !== 'sanctum') ?? l[0]!; bookRun(p, c, o.region, o.spec); done = o.spec.id === id; }
  expect(done).toBe(true); expect(questFlags(p)).toContain(`done_${id}`); expect(chapterView(p, 'sanctum')!.done).toBe(false);
});

describe('Stände von vorher', () => {
  const played = (r: RegionId, n: number) => CHAPTERS[r]!.pool.slice(0, n).map((t) => ({ id: t.id, site: `q_${t.id}` }));
  it.each(LATE)('%s: eine angefangene Etappe verlangt nicht nachträglich mehr, die nächste schon', (region) => {
    const before = Math.min(QUESTS_BEFORE, CHAPTER_QUESTS[region]![1]!); /* die Frostkrone verlangte schon immer weniger */ for (let free = 1; free <= before; free++) { const { p } = hero(region, { stage: 1, free, n: 5 + free, log: played(region, 4 + free) }), q = repairProfile(structuredClone(p)).profile, v = chapterView(q, region)!; expect(v).toMatchObject({ stage: 1, free, need: before }); expect(v.step!.due).toBe(free === before); }
    const { p, c } = hero(region, { stage: 1, free: before, n: 9, log: played(region, 8) }); bookRun(p, c, region, chapterView(p, region)!.offers[0]!.spec); expect(chapterView(p, region)).toMatchObject({ stage: 2, free: 0, need: CHAPTER_QUESTS[region]![2] });
  });
  it('der Boss bleibt offen, ein besiegter bleibt besiegt', () => {
    for (const region of LATE) {
      const { p, c } = hero(region, { stage: 5, n: 25, log: played(region, 13) }), v = chapterView(p, region)!; expect(v.step).toMatchObject({ id: CHAPTERS[region]!.boss.id, due: true });
      bookRun(p, c, region, v.offers[0]!.spec); expect(chapterView(repairProfile(structuredClone(p)).profile, region)).toMatchObject({ done: true, offers: [] });
    }
  });
  it('was beim ersten Auftrag einer Etappe galt, steht im Stand und überlebt das Laden; Niederlagen sind vermerkt', () => {
    const { p, c } = hero('sanctum'); bookRun(p, c, 'sanctum', chapterView(p, 'sanctum')!.offers[0]!.spec); const lost = chapterView(p, 'sanctum')!.offers[0]!.spec; bookRun(p, c, 'sanctum', lost, false);
    const s = save(repairProfile(structuredClone(p)).profile, 'sanctum'); expect(s).toEqual(save(p, 'sanctum')); expect(s.need).toBe(CHAPTER_QUESTS.sanctum![0]); expect(s.log.map((l) => !!l.lost)).toEqual([false, true]);
  });
});
