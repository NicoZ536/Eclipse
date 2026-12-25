/** Die Kette hinauf im Spielstand: Bestmarke, Tageslohn, Verluste, alte und beschädigte Stände. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { ClimbState, RunState } from '../src/contracts/sim';
import { CHAIN } from '../src/data/chain';
import { GOALS } from '../src/data/goals';
import { MARKS, markFlags, nextMark } from '../src/data/climb';
import { buildSetup } from '../src/meta/setup';
import { World } from '../src/sim/World';
import { spec } from './helpers';
import { climbOf, heightOn, paidOn } from '../src/meta/climb';
import { bookRun } from '../src/meta/booking';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult, keepShare, updateUnlocks } from '../src/meta/run';
import { repairProfile } from '../src/meta/saving/repair';
import { chainDone } from './meta.helpers';
import { boardLines } from '../src/ui/hud/boardlogic';
import { ascentLine, untilNext } from '../src/ui/panels/chapters/ascent';

const DAY = '2026-12-24', NEXT = '2026-12-25';
const fresh = () => { const p = newProfile(), c = newCharacter('Probe', 'guardian'); c.level = 24; p.characters.push(c); p.activeCharacter = c.id; return { p, c }; };
const loot = () => ({ xp: 500, resources: { gold: 1000 }, items: [], kills: 40, damage: 9000, healing: 0, downs: 0 });
const ran = (height: number, o: Partial<ClimbState> = {}): RunState => ({ phase: 'active', regionId: 'skychain', difficulty: 'wanderer', seed: 1, time: 500, cleared: [], secrets: 0, climb: { height, burdens: [], rest: true, smiths: 0, ...o } }) as unknown as RunState;

describe('Kette im Spielstand', () => {
  it('öffnet sich, sobald Nesrin besiegt ist', () => { const { p } = fresh(); updateUnlocks(p, 30); expect(p.story.unlockedRegions).not.toContain('skychain'); for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'light_keeper'] as const) p.story.bosses[b] = 'wanderer'; updateUnlocks(p, 30); expect(p.story.unlockedRegions).toContain('skychain'); });
  it('die Höhe zählt auch nach einer Niederlage, die Bestmarke fällt nie', () => {
    const { p, c } = fresh(), a = applyRunResult(p, c, ran(8), loot(), false); expect(a.climb).toMatchObject({ height: 8, best: 8, record: true }); const b = applyRunResult(p, c, ran(5), loot(), true); expect(b.climb).toMatchObject({ height: 5, best: 8, record: false }); expect(climbOf(p)).toEqual({ best: 8 }); expect(b.unlocked.some((t) => t.includes('Bestmarke'))).toBe(false);
    expect(applyRunResult(p, c, ran(0), loot(), false).climb).toBeUndefined();
  });
  it('kein schneller Sieg, keine Bossbeute, und wer hoch war, rettet mehr', () => { const { p, c } = fresh(), s = applyRunResult(p, c, ran(5), loot(), true); expect(p.story.flags.n_swift ?? 0).toBe(0); expect(Object.keys(p.story.bosses)).toEqual([]); expect(s.itemsKept).toEqual([]); expect(keepShare(p, ran(9))).toBeGreaterThan(keepShare(p, ran(2))); expect(keepShare(p, ran(40))).toBeLessThanOrEqual(0.9); });
  it('Tageslohn kommt je Stufe einmal am Tag, am nächsten Tag wieder', () => {
    const { p, c } = fresh(), gold = () => p.resources.gold, play = (h: number, day: string) => { const from = gold(), s = applyRunResult(p, c, ran(h, { day }), { ...loot(), resources: {} }, true); return { s, got: gold() - from - (s.goals ?? []).reduce((v, id) => v + (GOALS.find((g) => g.id === id)?.reward.gold ?? 0), 0) }; };
    expect(play(4, DAY).got).toBe(0); expect(play(6, DAY).got).toBe(CHAIN.daily[0]!.gift.gold); expect(play(7, DAY).got).toBe(0); expect(play(12, DAY).got).toBe(CHAIN.daily[1]!.gift.gold); expect(play(30, DAY).got).toBe(0); expect([heightOn(p, DAY), paidOn(p, DAY), heightOn(p, NEXT)]).toEqual([30, 2, 0]);
    expect(play(11, NEXT).got).toBe(CHAIN.daily[0]!.gift.gold! + CHAIN.daily[1]!.gift.gold!); expect(play(12, DAY).got).toBe(0); expect(climbOf(p)).toMatchObject({ best: 30, day: NEXT, top: 11, paid: 2 }); // ein alter Tag zahlt nicht noch einmal
  });
  it('der Server bucht dasselbe', () => { const { p, c } = fresh(); chainDone(p, false); const { phase: _p, ...run } = ran(6, { day: DAY, burdens: ['taut'] }), s = bookRun(p, c, { phase: 'victory', run, loot: loot(), story: ['boss_chain_daughter'], party: undefined }); expect(s.climb).toMatchObject({ height: 6, day: DAY, top: 6, gift: CHAIN.daily[0]!.gift }); expect(p.story.flags.boss_chain_daughter).toBeTruthy(); expect(climbOf(p).load).toBe(1); });
  it('Höhenmarken folgen allein aus der Bestmarke und wirken beim Aufbruch', () => {
    const { p, c } = fresh(); expect(markFlags(9)).toEqual([]); expect(MARKS.every((m, k) => !k || m.at > MARKS[k - 1]!.at)).toBe(true); expect(nextMark(0)!.at).toBe(10); expect(nextMark(99)).toBeUndefined();
    const start = (best: number) => { p.story.climb = { best }; const w = new World(spec('skychain', 5)), h = w.addPlayer(buildSetup(p, c)); w.step(); w.step(); return h; }, low = start(9), high = start(40); expect(low.setup!.story!.some((f) => f.startsWith('high_'))).toBe(false);
    expect(high.setup!.story!.filter((f) => f.startsWith('high_'))).toHaveLength(MARKS.length); expect(high.potions).toBe(low.potions + 1); expect(high.stats.maxHp / low.stats.maxHp).toBeCloseTo(1.06, 2); expect(high.stats.power / low.stats.power).toBeCloseTo(1.06, 2);
  });
  it('Ziele sind erreichbar und nennen eine Belohnung', () => {
    const { p, c } = fresh(), own = GOALS.filter((g) => /^g_(chain|smiths|burdens|links)/.test(g.id)); expect(own).toHaveLength(8); chainDone(p, false); p.story.flags.boss_chain_daughter = 1; p.story.flags.boss_chain_father = 1; const done = new Set<string>();
    for (let d = 10; d < 17; d++) for (const id of applyRunResult(p, c, ran(31, { day: `2026-12-${d}`, burdens: ['taut', 'crowd', 'heavy'] }), loot(), true).goals ?? []) done.add(id); expect(own.filter((g) => !done.has(g.id)).map((g) => g.id)).toEqual([]);
  });
  it('alte Stände laden unverändert, Unsinn wird zurechtgerückt', () => {
    const { p } = fresh(), old = repairProfile(structuredClone(p)); expect(old.profile.story.climb).toBeUndefined(); expect(old.profile.story).toEqual(p.story);
    const bad = structuredClone(p) as unknown as { story: Record<string, unknown>; openRun?: unknown }; bad.story.climb = { best: -4, day: 'gestern', top: 9, paid: 77, load: 99, name: 'x' }; expect(repairProfile(bad).profile.story.climb).toEqual({ best: 0, load: 6 }); bad.story.climb = { best: 12.6, day: DAY, top: 7, paid: 9 }; expect(repairProfile(bad).profile.story.climb).toMatchObject({ day: DAY, top: 7, paid: 2 }); bad.story.climb = 'kaputt'; expect(repairProfile(bad).profile.story.climb).toEqual({ best: 0 });
    const c = p.characters[0]!; bad.story.climb = undefined; bad.openRun = { ...ran(7, { day: DAY, burdens: ['taut', 'quatsch' as never] }), id: 'r', characterId: c.id, savedAt: 1, loot: loot() }; expect(repairProfile(bad).profile.openRun?.climb).toEqual({ height: 7, day: DAY, burdens: ['taut'], rest: true, smiths: 0 });
  });
  it('Anzeige: Höhe, Lasten und die Zeit bis zur nächsten Kette', () => {
    expect(boardLines(ran(1)).map((l) => l.text)).toEqual(['1 Glied hoch']); expect(boardLines(ran(7, { day: DAY, burdens: ['taut', 'crowd'] })).map((l) => l.text)).toEqual(['7 Glieder hoch, Kette des Tages', 'Lasten: Straffe Kette, Volle Schicht']);
    expect(ascentLine({ height: 7, best: 12, record: false, burdens: ['taut'], day: DAY, top: 9 })).toBe('Deine Bestmarke: 12 Glieder, heute am höchsten: 9 Glieder, mit einer Last'); expect(ascentLine({ height: 3, from: 2, best: 9, record: false, burdens: [] })).toBe('Deine Bestmarke: 9 Glieder, ab dem 3. Glied dabei'); expect([untilNext(Date.UTC(2026, 11, 24, 3)), untilNext(Date.UTC(2026, 11, 24, 22, 40)), untilNext(Date.UTC(2026, 11, 24, 23, 30))]).toEqual(['in 21 Stunden', 'in einer Stunde', 'in 30 Minuten']);
  });
});
