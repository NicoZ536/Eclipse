/** Kapitel 2 und 3: Reihenfolge, Abwechslung, Wunsch und Gespräche. Der Ablauf im Allgemeinen steht in meta.chapters.test.ts. */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { STORY_REGIONS, type RegionId } from '../src/contracts/ids';
import { Rng } from '../src/core/rng';
import { ADOPTED, CHAPTERS, adoptedFlag, questsOf } from '../src/data/chapters';
import { HUB_NPCS } from '../src/data/npcs';
import { usePace } from '../src/data/pace';
import { gateOpen } from '../src/data/story/types';
import { chapterRuns, chapterView, questFlags, questFor } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { Regions } from '../src/sim/registry';
import { siteOf } from '../src/sim/world/gen/sites';
import { playedBefore } from './chapters.path';

usePace(true);
/** Kapitel und die Bosse, die davor fallen mussten */
const MINE = ([['valtheris', ['hollow_stag']], ['sanctum', ['hollow_stag', 'fallen_guardian']]] as const).filter(([r]) => CHAPTERS[r]);
const hero = (region: RegionId, before: readonly string[]) => { const p = newProfile(), c = newCharacter('Test', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; for (const b of before) (p.story.bosses as Record<string, string>)[b] = 'wanderer'; if (!p.story.unlockedRegions.includes(region)) p.story.unlockedRegions.push(region); return { p, c }; };
function book(p: ProfileSave, c: CharacterSave, regionId: RegionId, q: QuestSpec, complete = true) {
  const need = q.kind === 'boss' ? 1 : 3, run = { regionId, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, quest: { ...q, need, done: complete ? need : 0, complete, marks: [], what: '' }, ...(q.kind === 'boss' && complete ? { bossDown: true } : {}) } as unknown as RunState;
  return applyRunResult(p, c, run, { xp: 50, resources: {}, items: [], kills: 3, damage: 1, healing: 0, downs: 0 }, complete);
}
const mapOf = (q: QuestSpec) => siteOf(q.site)!.map;

/** Jeder Auftrag hat seinen eigenen Abschnitt, darum darf er wiederkommen, aber erst nach acht Läufen (meta/chapters, AGAIN); an alten Schauplätzen gilt weiter: nie zweimal am selben Ort. */
const soonAgain = (l: { id: string; site: string }[]) => l.flatMap((q, i) => { const k = l.slice(0, i).map((o) => `${o.id} ${o.site}`).lastIndexOf(`${q.id} ${q.site}`); return k >= 0 && (q.site !== `q_${q.id}` || i - k <= 8) ? [`${q.id} nach ${i - k}`] : []; });

describe.each(MINE)('Kapitel %s', (region, before) => {
  const c = CHAPTERS[region]!;
  it('führt in der richtigen Reihenfolge zum Boss, nie zweimal dieselbe Art oder derselbe Grundriss hintereinander', () => {
    for (let seed = 0; seed < 80; seed++) {
      const { p, c: me } = hero(region, before), rng = new Rng(seed), played: QuestSpec[] = []; playedBefore(p, region);
      for (let i = 0; i < 40 && !chapterView(p, region)!.done; i++) {
        const v = chapterView(p, region)!, main = v.offers.filter((o) => !o.extra); expect(v.offers.length).toBeGreaterThanOrEqual(3); expect(new Set(v.offers.map((o) => o.spec.id)).size).toBe(v.offers.length);
        const q = (seed ? rng.pick(main) : main[0]!).spec; expect(questFor(p, siteOf(q.site)!.region, 'wanderer', q.id)).toEqual(q); played.push(q); book(p, me, region, q);
      }
      expect(played, `${seed}`).toHaveLength(chapterRuns(region)); expect(p.story.bosses[Regions.get(region).boss!]).toBe('wanderer'); expect(played.filter((q) => q.step === 'story').map((q) => q.id)).toEqual(c.stages.map((s) => s.story.id));
      for (let i = 1; i < played.length; i++) { const a = played[i - 1]!, b = played[i]!, at = `${seed}: ${a.id} ${a.site} -> ${b.id} ${b.site}`; expect(mapOf(b), at).not.toBe(mapOf(a)); if (b.step !== 'boss') expect(b.kind, at).not.toBe(a.kind); expect(b.level, at).toBeGreaterThanOrEqual(a.level); }
      expect(soonAgain(played), `${seed}`).toEqual([]); expect(new Set(played.map((q) => q.id)).size, `${seed}: Abwechslung`).toBeGreaterThanOrEqual(12);
    }
  });
  it('bietet jeden Rückweg in ein früheres Gebiet an, aber keinen zweimal; er zählt für dieses Kapitel', () => {
    const { p, c: me } = hero(region, before), trips: string[] = []; for (let i = 0; i < 40 && !chapterView(p, region)!.done; i++) {
      const v = chapterView(p, region)!, away = v.offers.filter((o) => o.region !== region); expect(v.offers.length, `${i}`).toBe(3); if (v.step!.due) expect(away).toHaveLength(0); else expect(away.length, `${i}`).toBeLessThanOrEqual(1);
      if (away[0]) { expect(trips, `${i}`).not.toContain(away[0].spec.id); trips.push(away[0].spec.id); } // Jeder hat nur seinen einen Ort (docs/MISSIONEN.md, Regel 1): Nicht in jeder Runde passt einer
      const o = away[0] ?? v.offers[0]!; expect(!!o.spec.long).toBe(o.spec.step !== 'free' && !!siteOf(o.spec.site)?.long); /* eigene Abschnitte haben schon ihre Länge */ if (!away[0]) { book(p, me, region, o.spec); continue; }
      expect(o.spec.chapter).toBe(region); expect(o.spec.level).toBe(c.stages[v.stage]!.level); expect(questFor(p, o.region, 'wanderer', o.spec.id)).toEqual(o.spec); expect(questFor(p, o.region, 'wanderer')).toBeNull(); expect(questFor(p, region, 'wanderer', o.spec.id)!.id).not.toBe(o.spec.id);
      const old = structuredClone(p.story.chapters?.[o.region]), s = book(p, me, o.region, o.spec); expect(s.quest?.complete).toBe(true); expect(p.story.chapters?.[o.region]).toEqual(old); expect(chapterView(p, region)!.free).toBe(v.free + 1);
    }
    expect(chapterView(p, region)!.done).toBe(true); expect(new Set(trips).size).toBe(c.back!.length);
  });
  it('erfüllt den Wunsch des Bewohners genau einmal', () => {
    const { p, c: me } = hero(region, before), wish = c.wish!.quest.id; let offered = 0;
    for (let i = 0; i < 40 && !chapterView(p, region)!.done; i++) { const v = chapterView(p, region)!, w = v.offers.find((o) => o.wish); if (w) offered++; expect(questFlags(p).includes(`done_${wish}`)).toBe(!!p.story.chapters?.[region]?.wish); book(p, me, region, (w ?? v.offers[0]!).spec); }
    expect(offered).toBe(1); expect(questFlags(p)).toContain(`done_${wish}`);
  });
  it('erzählt jeden Schritt im Hof: vorher, warum er nötig ist, danach, was sich geändert hat', () => {
    const { p, c: me } = hero(region, before); for (const n of HUB_NPCS) for (const t of n.talks) if (/_after_|_start$/.test(t.id)) p.story.flags[t.id] = 1; const told = new Set<string>(), own = (f: string) => /^(due|open|done)_/.test(f);
    const hear = () => { const f = new Set([...Object.keys(p.story.flags), ...questFlags(p), ...Object.keys(p.story.bosses).map((b) => `boss_${b}`)]); let n = 0; for (const o of HUB_NPCS) for (const t of o.talks) if (t.needs?.some(own) && !told.has(t.id) && gateOpen(t, f, f)) { told.add(t.id); n++; } return n; };
    for (let i = 0; i < 40 && !chapterView(p, region)!.done; i++) { const v = chapterView(p, region)!, q = (v.offers.find((o) => o.wish) ?? v.offers[0]!).spec; const news = hear(); if (q.step === 'story') expect(news, `vor ${q.id}`).toBeGreaterThan(0); const s = book(p, me, region, q); if (s.quest?.stageUp) expect(hear(), `nach ${q.id}`).toBeGreaterThan(0); }
    for (const st of c.stages) for (const k of ['open', 'due']) expect(HUB_NPCS.some((n) => n.talks.some((t) => t.needs?.includes(`${k}_${st.story.id}`))), `${k} ${st.story.id}: niemand spricht darüber`).toBe(true);
    const mine = HUB_NPCS.flatMap((n) => n.talks).filter((t) => t.needs?.some((f) => own(f) && f.includes(`_${region}_`))); expect(mine.length).toBeGreaterThanOrEqual(8); hear(); for (const t of mine) expect(told.has(t.id), `${t.id} erscheint nie`).toBe(true);
    const known = new Set(questsOf(c).flatMap((q) => [`due_${q.id}`, `open_${q.id}`, `done_${q.id}`])); for (const t of mine) for (const f of [...(t.needs ?? []), ...[t.until ?? []].flat()]) if (own(f)) expect(known.has(f), `${t.id}: ${f}`).toBe(true);
  });
  it('Texte: Bittsteller, Grund und Ergebnis zu jedem Auftrag', () => {
    const all = questsOf(c); for (const t of all) { expect(HUB_NPCS.some((n) => n.id === t.by), t.id).toBe(true); expect(t.why.length, t.id).toBeLessThanOrEqual(150); for (const s of [t.why, t.won, t.goal, t.then ?? '', ...t.found]) { expect(s, t.id).not.toMatch(/"|\.\.\.|\s{2}/); expect(s.length, `${t.id}: ${s}`).toBeLessThanOrEqual(150); } for (const s of [...t.found, t.won]) expect(s.length, `${t.id}: ${s}`).toBeLessThanOrEqual(95); }
    const lines = all.flatMap((t) => [t.why, t.won].filter(Boolean)); expect(new Set(lines).size).toBe(lines.length);
  });
});
it('Übergang: Reesa erklärt einem weiteren Spielstand einmal die Aufträge, passend zu seinem Stand', () => {
  const t = HUB_NPCS[0]!.talks.find((o) => o.id === 'talk_veyra_requests')!, on = (...f: string[]) => gateOpen(t, new Set(['talk_veyra_start', ...f]), new Set());
  expect(on()).toBe(false); expect(on(ADOPTED)).toBe(true); expect(on(ADOPTED, 'boss_eclipse_heart')).toBe(false);
  for (const c of Object.values(CHAPTERS)) if ((STORY_REGIONS as readonly string[]).includes(c.region) /* Kapitel nach dem Ende beginnen erst nach dem Herz der Eclipse, dann ist diese Erklärung vorbei */) expect(t.steps.shards!.alt!.map((a) => a[0]), c.region).toContain(`due_${c.boss.id}`);
  const gate = HUB_NPCS.find((n) => n.id === 'talla')!.talks.find((o) => o.id === 'talk_talla_gate')!, had = new Set(['done_valtheris_seals']); expect(gateOpen(gate, had, had)).toBe(true); expect(gateOpen(gate, new Set([...had, adoptedFlag('valtheris')]), had)).toBe(false);
});
