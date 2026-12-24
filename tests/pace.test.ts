/** Der Schalter `CHAPTERS_LIVE`: Aus gleicht das Spiel Fassung 34, An gilt der Umbau zu Kapiteln. Beide Stellungen nebeneinander. */
import { afterEach, describe, expect, it } from 'vitest';
import { hero, loot, runState } from './meta.helpers';
import { playRun } from './world.bot';
import { spec } from './helpers';
import { chaptersByAddress } from '../src/app/kapitel';
import { RARITY_DEF, generateItem } from '../src/data/items';
import { CHAPTERS_LIVE, CURVES, pace, usePace, withPace, xpForLevel } from '../src/data/pace';
import { PROLOG_RESOURCES } from '../src/data/prolog/reward';
import { bookQuest, chapterView, questFlags, questFor } from '../src/meta/chapters';
import * as A from '../src/meta/actions';
import { newCharacter, newProfile } from '../src/meta/profile';
import { contentSum } from '../src/meta/saving/compare';
import { repairProfile } from '../src/meta/saving/repair';
import { buildSetup } from '../src/meta/setup';
import { activate, startWorld } from '../src/meta/worlds';
import { Classes } from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';
import { heroOf } from '../server/rooms/hero';
import { Rng } from '../src/core/rng';

afterEach(() => usePace());
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('Aus: wie Fassung 34', () => {
  it('ist im ausgelieferten Spiel so gestellt und nennt die bisherigen Werte', () => {
    expect(pace().chapters).toBe(CHAPTERS_LIVE); usePace(false);
    expect([1, 5, 12, 29].map(xpForLevel)).toEqual([230, 1170, 3460, 30390]); expect(A.xpForLevel(30)).toBe(34060); expect(PROLOG_RESOURCES).toEqual({ gold: 180, essence: 12, moonwood: 12 });
    expect([RARITY_DEF.epic.weight, RARITY_DEF.legendary.weight, RARITY_DEF.legendary.minLevel, RARITY_DEF.mythic.weight]).toEqual([30, 5, 5, 0.5]);
    const s = Classes.get('shade'); expect([s.base.lifesteal, s.perLevel.maxHp, s.desc.endsWith('kritische Treffer geben Energie.')]).toEqual([0, 16, true]);
    const { p } = hero(); expect(A.buildingCost(p, 'smithy')).toEqual(withPace(true, () => { const c = A.buildingCost(p, 'smithy')!; return { ...c, gold: Math.round(c.gold! / 1.8) }; }));
  });
  it('schreibt nirgends Kapitel oder Vermerke in den Stand', () => {
    usePace(false); const p = newProfile(), c = newCharacter('A', 'guardian'); p.characters.push(c); activate(p, c.id); startWorld(p, newCharacter('B', 'shade'));
    expect(chapterView(p, 'woods')).toBeNull(); expect(questFor(p, 'woods', 'wanderer')).toBeNull(); expect(questFlags(p)).toEqual([]); const h = heroOf(p, c.id, 1); if (typeof h === 'string') throw new Error(h); expect('quests' in h.base).toBe(false); expect(h.setup.story!.join()).not.toMatch(/open_|due_|wait_/);
    const s = A.applyRunResult(p, c, runState({ cleared: 9 }), loot({ xp: 100 }), true); expect(s.unlocked).toContain('Neues Gebiet: Die Ruinen von Valtheris'); expect('quest' in s).toBe(false); expect(p.story.bosses.hollow_stag).toBe('wanderer');
    const quest = { ...withPace(true, () => questFor(newProfile(), 'woods', 'wanderer')!), need: 3, done: 3, complete: true, marks: [], what: '' }; expect(bookQuest(p, { regionId: 'woods', quest }, { lost: false, before: false })).toBeNull();
    const back = repairProfile(json(p)).profile, text = JSON.stringify([p, back]); expect(text).not.toContain('chapters'); expect(text).not.toContain('xpCurve'); expect(contentSum(back)).toBe(contentSum(p));
  });
  it('gibt den Gebieten dieselben Karten: Der dritte Grundriss gehört nur den Aufträgen', () => { for (const on of [false, true]) withPace(on, () => { for (let seed = 1; seed <= 12; seed++) { const m = generateLevel(spec('woods', seed)); expect(m.w === 208 && m.h === 192, `${seed}`).toBe(false); } }); });
  it('spielt eine freie Expedition bis zum Boss', () => { usePace(false); const r = playRun({ region: 'woods', seed: 7, cls: 'guardian', level: 5, maxMin: 20 }); expect(r.phase, r.stuck).toBe('victory'); expect(r.w.state.run.bossDown).toBe(true); expect(r.w.state.run.quest).toBeUndefined(); });
});

describe('Umschalten', () => {
  it('nimmt keinem Stand etwas, vor wie zurück', () => {
    for (const level of [1, 9, 22, 30]) {
      const { p, c } = withPace(false, () => { const h = hero({ level }); h.c.stats.runs = 4; h.c.xp = Math.floor((level === 30 ? CURVES[1]!.afterglow : CURVES[1]!.level(level)) * 0.4); return h; }), on = withPace(true, () => repairProfile(json(p)).profile), off = withPace(false, () => repairProfile(json(on)).profile), a = on.characters[0]!, b = off.characters[0]!;
      expect([a.level, a.xpCurve, b.level, b.xpCurve]).toEqual([level, withPace(true, () => pace().curve), level, undefined]); expect(Math.abs(b.xp - c.xp)).toBeLessThanOrEqual(1); expect(on.story.chapters!.woods?.stage ?? 0).toBe(level === 1 ? 0 : 4);
      expect(off.story.chapters).toEqual(on.story.chapters); /* bleibt liegen, bis der Schalter wieder an ist */ expect(withPace(true, () => repairProfile(json(off)).profile.story)).toEqual(on.story);
    }
  });
  it('gilt nur für den Block und fällt auch nach einem Fehler zurück', () => { const was = pace(); expect(() => withPace(!was.chapters, () => { expect(pace()).not.toBe(was); throw new Error('x'); })).toThrow('x'); expect(pace()).toBe(was); });
  it('Funde sind seltener, sonst gleich gebaut', () => { const n = (on: boolean) => withPace(on, () => { const rng = new Rng(3); let k = 0; for (let i = 0; i < 6000; i++) if (['legendary', 'mythic'].includes(generateItem(rng, { itemLevel: 25, classId: 'guardian' }).rarity)) k++; return k; }); expect(n(true)).toBeLessThan(n(false) * 0.8); expect(n(true)).toBeGreaterThan(0); });
  it('?kapitel wirkt nur beim Entwickeln oder mit ?debug', () => {
    const at = (q: string, dev: boolean) => { usePace(); chaptersByAddress(q, dev); return pace().chapters; };
    expect([at('?kapitel', false), at('', true), at('?debug', false)]).toEqual([CHAPTERS_LIVE, CHAPTERS_LIVE, CHAPTERS_LIVE]); expect([at('?kapitel', true), at('?debug&kapitel', false), at('?kapitel=0', true)]).toEqual([true, true, false]);
  });
  it('An: Schattenläufer ist zäher, der Text sagt es', () => { usePace(true); const s = Classes.get('shade'), { p, c } = hero(); expect([s.base.lifesteal, s.perLevel.maxHp]).toEqual([0.04, 20]); expect(s.desc).toContain('jeder Treffer heilt ein wenig.'); expect(buildSetup(p, c).story).toContain('open_woods_fog'); });
});
