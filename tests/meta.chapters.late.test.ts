/** Kapitel 4 und 5: Ablauf ohne Sackgasse, Reihenfolge, Merker, der Wunsch und die Gespräche dazu. Die Regeln selbst prüft meta.chapters.test.ts an Kapitel 1. */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { RegionId } from '../src/contracts/ids';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';
import { CHAPTERS, questText, questsOf } from '../src/data/chapters';
import { ashlands, ashlandsIdle } from '../src/data/story/chapters/ashlands';
import { citadel, citadelIdle } from '../src/data/story/chapters/citadel';
import type { ChapterTalks } from '../src/data/story/chapters';
import { CHAPTER_QUESTS, usePace } from '../src/data/pace';
import { BOSS_FLAG, gateOpen, type TalkLine } from '../src/data/story/types';
import { chapterRuns, chapterView, questFlags } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { repairProfile } from '../src/meta/saving/repair';
import { Regions } from '../src/sim/registry';
import { siteOf } from '../src/sim/world/gen/sites';
import { playedBefore } from './chapters.path';

usePace(true); // die neue Stellung, siehe CHAPTERS_LIVE

const ORDER: RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
const CASES: [RegionId, ChapterTalks, Record<string, TalkLine[]>][] = [['ashlands', ashlands, ashlandsIdle], ['citadel', citadel, citadelIdle]];

/** Jeder Auftrag hat seinen eigenen Abschnitt, darum darf er wiederkommen, aber erst nach acht Läufen (meta/chapters, AGAIN); an alten Schauplätzen gilt weiter: nie zweimal am selben Ort. */
const soonAgain = (l: { id: string; site: string }[]) => l.flatMap((q, i) => { const k = l.slice(0, i).map((o) => `${o.id} ${o.site}`).lastIndexOf(`${q.id} ${q.site}`); return k >= 0 && (q.site !== `q_${q.id}` || i - k <= 8) ? [`${q.id} nach ${i - k}`] : []; });

describe.each(CASES)('Kapitel %s', (region, talks, idle) => {
  const ch = CHAPTERS[region]!, before = ORDER.slice(0, ORDER.indexOf(region)), boss = Regions.get(region).boss!;
  const hero = () => { const p = newProfile(), c = newCharacter('Test', 'shade'); c.level = 20; p.characters.push(c); p.activeCharacter = c.id; for (const r of before) p.story.bosses[Regions.get(r).boss!] = 'wanderer'; p.story.unlockedRegions = [...before, region]; p.story.chapters = {}; return { p, c }; };
  const book = (p: ProfileSave, c: CharacterSave, q: QuestSpec, complete = true) => { const need = q.kind === 'boss' ? 1 : 3; return applyRunResult(p, c, { regionId: region, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, quest: { ...q, need, done: complete ? need : 1, complete, marks: [], what: '' }, ...(q.kind === 'boss' && complete ? { bossDown: true } : {}) } as unknown as RunState, { xp: 50, resources: {}, items: [], kills: 3, damage: 1, healing: 0, downs: 0 }, complete); };
  const mine = (p: ProfileSave) => questFlags(p).filter((f) => questsOf(ch).some((q) => f.endsWith(`_${q.id}`))), kindOf = (id: string) => questText(id)!.kind, mapOf = (q: QuestSpec) => siteOf(q.site)!.map;

  it('hat fünf Etappen mit steigendem Level, genug freie Aufträge und mindestens drei Grundrisse', () => {
    expect(ch.stages).toHaveLength(5); expect(chapterRuns(region)).toBe(CHAPTER_QUESTS[region]!.reduce((a, b) => a + b, 0) + 6); expect(ch.stages[0]!.level).toBe(Regions.get(region).level); for (let i = 1; i < 5; i++) expect(ch.stages[i]!.level).toBe(ch.stages[i - 1]!.level + 1); expect(ch.bossLevel).toBe(ch.stages[4]!.level + 1);
    expect(ch.pool.length).toBeGreaterThanOrEqual(12); expect(new Set(questsOf(ch).filter((q) => !ch.back!.includes(q)).flatMap((q) => q.sites.map((s) => siteOf(s)!.map))).size).toBeGreaterThanOrEqual(3); for (const q of questsOf(ch)) { const own = q.sites[0] === `q_${q.id}`; /* eigener Abschnitt: genau einer, docs/MISSIONEN.md Regel 1 */ expect(q.sites.length, q.id).toBeGreaterThanOrEqual(own ? 1 : 2); expect(new Set(q.sites.map((s) => siteOf(s)!.map)).size, q.id).toBeGreaterThanOrEqual(own ? 1 : 2); for (const s of q.sites) if (ch.back!.includes(q)) expect(before, q.id).toContain(siteOf(s)!.region); else expect(siteOf(s)!.region, q.id).toBe(region); }
    expect(new Set(questsOf(ch).map((q) => q.why)).size).toBe(questsOf(ch).length); expect(new Set(questsOf(ch).map((q) => q.name)).size).toBe(questsOf(ch).length);
  });
  it('kommt immer zum Boss, gleich wie man wählt und wie oft man scheitert; nie zweimal dieselbe Art oder derselbe Grundriss', () => {
    for (let seed = 0; seed < 60; seed++) {
      const { p, c } = hero(), rng = new Rng(seed + 5); playedBefore(p, region); const won: QuestSpec[] = []; let wish = 0;
      for (let i = 0; i < 60 && !chapterView(p, region)!.done; i++) {
        const v = chapterView(p, region)!, main = v.offers.filter((o) => !o.extra), o = seed ? rng.pick(main) : main[0]!, last = won.at(-1), at = `${seed}.${i}: ${last?.id} ${last?.site} -> ${o.spec.id} ${o.spec.site}`; expect(v.offers.length, at).toBeGreaterThanOrEqual(2);
        if (last && !(seed && i && p.story.chapters![region]!.fails)) { expect(mapOf(o.spec), at).not.toBe(mapOf(last)); if (o.spec.step !== 'boss') expect(o.spec.kind, at).not.toBe(kindOf(last.id)); }
        if (seed % 3 === 2 && o.spec.step !== 'free' && rng.chance(0.4)) { book(p, c, o.spec, false); continue; }
        if (o.wish) wish++; book(p, c, o.spec); won.push(o.spec);
      }
      expect(chapterView(p, region)!.done, `${seed}`).toBe(true); expect(won, `${seed}`).toHaveLength(chapterRuns(region)); expect(p.story.bosses[boss]).toBe('wanderer'); expect(won.filter((q) => q.step === 'story').map((q) => q.id)).toEqual(ch.stages.map((s) => s.story.id)); expect(wish, `${seed}`).toBeLessThanOrEqual(1);
      if (seed % 3 !== 2) expect(soonAgain(won), `${seed}`).toEqual([]); if (!seed) { expect(new Set(won.map((q) => q.id)).size, 'das erste Angebot ist immer neu').toBe(won.length); expect(wish).toBe(1); }
    }
  });
  it('merkt sich den erfüllten Wunsch, auch nach dem Laden, und bietet ihn nie wieder an', () => {
    const { p, c } = hero(), id = ch.wish!.quest.id; let seen = 0; expect(mine(p)).not.toContain(`open_${id}`);
    for (let i = 0; i < 40 && !chapterView(p, region)!.done; i++) { const v = chapterView(p, region)!; if (v.stage < ch.wish!.from) expect(v.offers.some((o) => o.wish)).toBe(false); else if (!p.story.chapters![region]!.wish) expect(mine(p)).toContain(`open_${id}`); const o = v.offers.find((q) => q.wish) ?? v.offers[0]!; if (o.wish) seen++; book(p, c, o.spec); if (seen) { expect(mine(p)).toContain(`done_${id}`); expect(mine(p)).not.toContain(`open_${id}`); } }
    expect(seen).toBe(1); const back = repairProfile(structuredClone(p)).profile; expect(back.story.chapters![region]!.wish).toBe(true); expect(mine(back)).toContain(`done_${id}`);
  });
  it('bietet den Wunsch auch nach einem gescheiterten Versuch bald wieder an', () => {
    const { p, c } = hero(); let failed = false, wait = 0;
    for (let i = 0; i < 40 && !chapterView(p, region)!.done; i++) {
      const v = chapterView(p, region)!, w = v.offers.find((q) => q.wish);
      if (!failed) { if (w) { book(p, c, w.spec, false); failed = true; } else book(p, c, v.offers[0]!.spec); continue; }
      if (w) break; wait++; book(p, c, v.offers.find((o) => !o.extra)!.spec);
    }
    expect(failed).toBe(true); expect(wait).toBeLessThanOrEqual(3);
  });
  it('zu jedem Schritt spricht jemand: vorher, warum, danach, was sich geändert hat', () => {
    const { p, c } = hero(), all = Object.values(talks).flat(), flags = () => new Set([...questFlags(p), ...before.map((r) => `boss_${Regions.get(r).boss!}`), ...(p.story.bosses[boss] ? [`boss_${boss}`] : []), 'talk_brannoc_confession', 'talk_veyra_after_oracle', 'talk_veyra_after_tyrant', /* beim nächsten Besuch nach dem Ende */ ...(p.story.bosses.eclipse_heart ? ['veyra', 'brannoc', 'ysolde', 'maera', 'corvin', 'talla'].map((n) => `talk_${n}_after_heart`) : [])]), open = () => all.filter((t) => gateOpen(t, flags(), flags())).map((t) => t.id), met = new Set<string>();
    let last = open(); expect(last.length, 'Einstieg').toBeGreaterThan(0); for (const t of last) met.add(t);
    while (!chapterView(p, region)!.done) { const v = chapterView(p, region)!, o = v.offers.find((q) => q.wish) ?? v.offers[0]!; if (v.step!.due && o.spec.step === 'story') expect(idle.veyra!.some((l) => l.needs?.includes(`due_${v.step!.id}`)), v.step!.id).toBe(true); book(p, c, o.spec); const now = open(); if (o.spec.step === 'story') expect(now.filter((t) => !last.includes(t)).length, `nach ${o.spec.id}`).toBeGreaterThan(0); for (const t of now) met.add(t); last = now; }
    expect([...met].sort()).toEqual(all.map((t) => t.id).sort()); for (const t of all) for (const f of t.needs ?? []) expect(/^(done|open|due)_/.test(f) ? Object.values(CHAPTERS).flatMap(questsOf).some((q) => f.endsWith(q.id)) : Object.values(BOSS_FLAG).includes(f as never) || f.startsWith('talk_') || f.startsWith('done_'), f).toBeTruthy();
  });
});
