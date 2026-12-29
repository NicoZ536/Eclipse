/** Kapitel der Unterstadt (Etappe 7): Ablauf bis zu Osric ohne Sackgasse, Belohnungen, Merker, Gespräche, alte Spielstände. */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { GameSession } from '../src/contracts/app';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { filmDue, filmFits } from '../src/app/chapterFilm';
import { Rng } from '../src/core/rng';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { HUB_NPCS, NPCS } from '../src/data/npcs';
import { usePace } from '../src/data/pace';
import { undercity as talks, undercityIdle as idle } from '../src/data/story/chapters/undercity';
import { UNDER, SEA, MORNING } from '../src/data/stages';
import { gateOpen } from '../src/data/story/types';
import { chapterRuns, chapterView, questFlags } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { repairProfile } from '../src/meta/saving/repair';
import { Regions } from '../src/sim/registry';
import { siteOf } from '../src/sim/world/gen/sites';

usePace(true);
const ch = CHAPTERS.undercity!, region = 'undercity' as const, boss = 'councilman' as const, BEFORE = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'mistsea'] as const;
const hero = () => { const p = newProfile(), c = newCharacter('Test', 'shade'); c.level = 30; p.characters.push(c); p.activeCharacter = c.id; for (const r of BEFORE) p.story.bosses[Regions.get(r).boss!] = 'wanderer'; p.story.unlockedRegions = [...BEFORE, region]; return { p, c }; };
const book = (p: ProfileSave, c: CharacterSave, q: QuestSpec, complete = true) => { const need = q.kind === 'boss' ? 1 : 3; return applyRunResult(p, c, { regionId: region, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, quest: { ...q, need, done: complete ? need : 1, complete, marks: [], what: '' }, ...(q.kind === 'boss' && complete ? { bossDown: true } : {}) } as unknown as RunState, { xp: 50, resources: {}, items: [], kills: 3, damage: 1, healing: 0, downs: 0 }, complete); };
const mine = (p: ProfileSave) => questFlags(p).filter((f) => questsOf(ch).some((q) => f.endsWith(`_${q.id}`)));

describe('Kapitel der Unterstadt', () => {
  it('hat fünf Abschnitte in 15 Läufen, jeder mit Belohnung, und einen Boss unter dem Level des nächsten Gebiets', () => {
    expect(ch.stages).toHaveLength(5); expect(chapterRuns(region)).toBe(15); expect(questsOf(ch).length).toBeGreaterThanOrEqual(12); expect(questsOf(ch).length).toBeLessThanOrEqual(17); expect(ch.stages[0]!.level).toBe(SEA.level); expect(ch.bossLevel).toBe(UNDER.level); expect(ch.bossLevel).toBeLessThan(MORNING.level);
    expect(new Set(ch.stages.map((s) => s.perk!.name)).size).toBe(5); expect(new Set(questsOf(ch).map((q) => q.why)).size).toBe(questsOf(ch).length); expect(new Set(questsOf(ch).map((q) => q.name)).size).toBe(questsOf(ch).length);
    const kinds = ch.pool.map((q) => q.kind); for (const k of kinds) expect(kinds.filter((o) => o === k).length, k).toBeLessThanOrEqual(2); expect(new Set(questsOf(ch).map((q) => q.kind)).size).toBeGreaterThanOrEqual(8); expect(questsOf(ch).filter((q) => q.kind === 'bell')).toHaveLength(2);
    for (const q of questsOf(ch)) for (const s of q.sites) expect(siteOf(s), `${q.id} ${s}`).toBeTruthy(); for (const q of ch.back!) for (const s of q.sites) expect(siteOf(s)!.region, q.id).not.toBe(region);
  });
  it('kommt immer zu Osric, gleich wie man wählt und wie oft man scheitert', () => {
    let short = 0; for (let seed = 0; seed < 60; seed++) {
      const { p, c } = hero(), rng = new Rng(seed + 5), won: QuestSpec[] = [];
      for (let i = 0; i < 60 && !chapterView(p, region)!.done; i++) { const v = chapterView(p, region)!, main = v.offers.filter((o) => !o.extra), o = seed ? rng.pick(main) : main[0]!; expect(v.offers.length, `${seed}.${i}`).toBeGreaterThanOrEqual(2); if (seed % 3 === 2 && rng.chance(0.35)) { book(p, c, o.spec, false); continue; } book(p, c, o.spec); won.push(o.spec); }
      expect(chapterView(p, region)!.done, `${seed}`).toBe(true); if (won.length < 15) short++; expect(won.length, `${seed}`).toBeGreaterThanOrEqual(14); expect(won.length).toBeLessThanOrEqual(15); expect(p.story.bosses[boss]).toBe('wanderer'); expect(won.filter((q) => q.step === 'story').map((q) => q.id)).toEqual(ch.stages.map((s) => s.story.id)); expect(won.at(-1)!.id).toBe(ch.boss.id);
    }
    expect(short, 'selten einer weniger, damit nicht dreimal dieselbe Art kommt').toBeLessThanOrEqual(5);
  });
  it('merkt sich Schritte und Wunsch auch nach dem Laden', () => {
    const { p, c } = hero(), id = ch.wish!.quest.id; let wished = false;
    for (let i = 0; i < 40 && !chapterView(p, region)!.done; i++) { const v = chapterView(p, region)!, o = v.offers.find((q) => q.wish) ?? v.offers[0]!; if (o.wish) { expect(wished).toBe(false); wished = true; } book(p, c, o.spec); const back = repairProfile(structuredClone(p)).profile; expect(mine(back)).toEqual(mine(p)); }
    expect(wished).toBe(true); expect(mine(p)).toContain(`done_${id}`); for (const s of ch.stages) expect(mine(p)).toContain(`done_${s.story.id}`);
  });
  it('alte Spielstände: Wer Osric schon besiegt hat, ist fertig und hat alle Belohnungen; wer die Unterstadt nur offen hat, fängt vorn an', () => {
    const { p } = hero(); expect(chapterView(p, region)).toMatchObject({ stage: 0, done: false }); expect(mine(p).some((f) => f.startsWith('done_'))).toBe(false); expect(repairProfile(structuredClone(p)).profile.story.unlockedRegions).toContain(region);
    p.story.bosses[boss] = 'nightmare'; const back = repairProfile(structuredClone(p)).profile; expect(back.story.bosses[boss]).toBe('nightmare'); expect(chapterView(back, region)!.done).toBe(true); for (const s of ch.stages) expect(mine(back), s.story.id).toContain(`done_${s.story.id}`);
  });
  it('zu jedem Schritt spricht jemand, und jedes Gespräch kommt vor', () => {
    const { p, c } = hero(), all = Object.values(talks).flat(), flags = () => new Set([...Object.keys(p.story.flags), ...questFlags(p), ...Object.keys(p.story.bosses).map((b) => `boss_${b}`), 'links_12', 'talk_ysolde_underway']), open = () => all.filter((t) => gateOpen(t, flags(), flags())).map((t) => t.id), met = new Set<string>(); let last = open(); expect(last.length, 'Einstieg').toBeGreaterThan(0); for (const t of last) met.add(t);
    while (!chapterView(p, region)!.done) { const v = chapterView(p, region)!, o = v.offers.find((q) => q.wish) ?? v.offers[0]!; if (v.step!.due && o.spec.step === 'story') expect(idle.veyra!.some((l) => l.needs?.includes(`due_${v.step!.id}`)), v.step!.id).toBe(true); book(p, c, o.spec); const now = open(); if (o.spec.step === 'story') expect(now.filter((t) => !last.includes(t)).length, `nach ${o.spec.id}`).toBeGreaterThan(0); for (const t of now) met.add(t); last = now; }
    expect([...met].sort()).toEqual(all.map((t) => t.id).sort()); const known = new Set([...HUB_NPCS, ...NPCS].map((n) => n.id)); for (const who of [...Object.keys(talks), ...Object.keys(idle)]) expect(known.has(who), who).toBe(true); for (const q of questsOf(ch)) expect(known.has(q.by ?? ''), `${q.id} ${q.by}`).toBe(true);
  });
  it('vom Nebelmeer führt ein Gespräch nach dem anderen bis an die Kellertür, und Runas Schlüssel kommt darin vor', () => {
    const { p } = hero(), flags = new Set([...Object.keys(p.story.flags), ...questFlags(p), ...Object.keys(p.story.bosses).map((b) => `boss_${b}`)]), path: string[] = [], told: string[] = [];
    for (let k = 0; k < 40; k++) for (const n of HUB_NPCS) { const t = n.talks.find((o) => !flags.has(o.id) && gateOpen(o, flags, flags)); if (t) { flags.add(t.id); path.push(t.id); if (/sea|underway|cellar/.test(t.id)) told.push(...Object.values(t.steps).map((x) => x.text)); } }
    expect(path).toContain('talk_maera_cellar_knocks'); expect(path.indexOf('talk_ysolde_underway')).toBeLessThan(path.indexOf('talk_maera_cellar_knocks')); expect(path.indexOf('talk_ysolde_sea')).toBeLessThan(path.indexOf('talk_ysolde_underway')); expect(path.indexOf('talk_ysolde_sea')).toBeGreaterThanOrEqual(0); expect(told.join(' ')).toMatch(/Sechzig hat danach niemand mehr gesehen/); expect(told.join(' ')).toMatch(/Runas Schlüssel/);
  });
  it('der Schlussfilm kommt nur nach dem Kapitelboss und nur für den, der ihn selbst besiegt hat', () => {
    const s = (quest: object | null, phase = 'victory') => ({ state: { run: { phase, regionId: region, firstWin: true, ...(quest ? { quest } : {}) }, actors: [{ id: 1, kind: 'player', defId: 'shade', look: { weapon: 'none' } }] } }) as unknown as GameSession;
    expect(filmDue(s({ step: 'boss', complete: true }))?.id).toBe('u_close'); expect(filmDue(s({ step: 'story', complete: true }))).toBeNull(); expect(filmDue(s(null))).toBeNull(); expect(filmDue(s({ step: 'boss', complete: false }, 'failed'))).toBeNull(); const { p } = hero(); expect(filmFits('u_close', p.story)).toBe(false); p.story.bosses[boss] = 'wanderer'; expect(filmFits('u_close', p.story)).toBe(true);
  });
});
