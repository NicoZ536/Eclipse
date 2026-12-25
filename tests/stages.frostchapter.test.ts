/** Kapitel Frostkrone: Aufbau, Reihenfolge, Gespräche, Belohnungen je Abschnitt, alte Stände. Ausgeschaltet: tests/stages.off.test.ts. Zeiten und Härte: docs/befunde/kapitel-frostkrone.md */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { filmDue } from '../src/app/chapterFilm';
import { Rng } from '../src/core/rng';
import { CHAPTERS, doneFlag, questsOf } from '../src/data/chapters';
import { FROST, LIGHT } from '../src/data/stages';
import { HUB_NPCS } from '../src/data/npcs';
import { frostcrown as talks, frostcrownIdle as idle } from '../src/data/story/chapters/frostcrown';
import { gateOpen } from '../src/data/story/types';
import { chapterRuns, chapterView, questFlags, questFor } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { repairProfile } from '../src/meta/saving/repair';
import { buildSetup } from '../src/meta/setup';
import { Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { NAMED } from '../src/sim/world/quests';
import { siteOf } from '../src/sim/world/gen/sites';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { generateLevel } from '../src/sim/world/generator';
import { setupFor, spec } from './helpers';
import { playRun } from './world.bot';

const ch = CHAPTERS.frostcrown!, all = questsOf(ch), OLD = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const, STEPS = [...ch.stages.map((s) => ({ t: s.story, level: s.level })), { t: ch.boss, level: ch.bossLevel }];
const hero = () => { const p = newProfile(), c = newCharacter('Test', 'shade'); c.level = 27; p.characters.push(c); p.activeCharacter = c.id; for (const r of OLD) p.story.bosses[Regions.get(r).boss!] = 'wanderer'; p.story.unlockedRegions = [...OLD, 'frostcrown']; p.story.chapters = {}; return { p, c }; };
const book = (p: ProfileSave, c: CharacterSave, q: QuestSpec, complete = true) => { const boss = q.kind === 'boss', need = boss ? 1 : 3; return applyRunResult(p, c, { regionId: siteOf(q.site)!.region, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, quest: { ...q, need, done: complete ? need : 1, complete, marks: [], what: '' }, ...(boss && complete ? { bossDown: true } : {}) } as unknown as RunState, { xp: 50, resources: {}, items: [], kills: 3, damage: 1, healing: 0, downs: 0 }, complete); };
const map = (q: QuestSpec) => siteOf(q.site)!.map;

describe('Kapitel Frostkrone', () => {
  it('hat fünf Abschnitte, 17 Läufe, 16 Aufträge und passt zwischen Zitadelle und Wüste', () => {
    expect(ch.stages).toHaveLength(5); expect(chapterRuns('frostcrown')).toBe(17); expect(all).toHaveLength(16); const l = [...ch.stages.map((s) => s.level), ch.bossLevel]; l.slice(1).forEach((x, i) => expect(x).toBeGreaterThanOrEqual(l[i]!)); expect(l[0]).toBe(CHAPTERS.citadel!.bossLevel); expect(l.at(-1)).toBeLessThan(LIGHT.level); expect(l).toContain(FROST.level);
    for (const q of all) { expect(new Set(q.sites.map((s) => siteOf(s)!.map)).size, q.id).toBeGreaterThanOrEqual(siteOf(`q_${q.id}`) ? 1 : 2); for (const s of q.sites) expect(siteOf(s)!.region === 'frostcrown', `${q.id} ${s}`).toBe(!ch.back!.includes(q)); expect(q.why.length, q.id).toBeLessThanOrEqual(150); if (q.foe) expect(NAMED[q.foe]?.name, q.id).toBeTruthy(); }
    for (const k of ['id', 'name', 'why', 'won'] as const) expect(new Set(all.map((q) => q[k])).size, k).toBe(16); expect(new Set(all.map((q) => q.kind)).size, 'alle Arten kommen vor').toBe(10); for (const s of ch.stages) expect(s.perk!.text).toMatch(/Frostkrone/);
    const used = new Set(Object.entries(CHAPTERS).flatMap(([r, c]) => (r === 'frostcrown' ? [] : questsOf(c!).map((q) => q.kind)))); expect(used.has('sled'), 'den Schlitten gibt es nur hier').toBe(false);
  });
  it('kommt immer zu Edda, gleich wie man wählt und wie oft man scheitert; nie zweimal dieselbe Art oder derselbe Grundriss', () => {
    for (let seed = 0; seed < 60; seed++) {
      const { p, c } = hero(), rng = new Rng(seed + 5), won: QuestSpec[] = []; for (let i = 0; i < 60 && !chapterView(p, 'frostcrown')!.done; i++) {
        const v = chapterView(p, 'frostcrown')!, main = v.offers.filter((o) => !o.extra), o = seed ? rng.pick(main) : main[0]!, last = won.at(-1), at = `${seed}.${i}: ${last?.id} ${last?.site} -> ${o.spec.id} ${o.spec.site}`; expect(v.offers.length, at).toBeGreaterThanOrEqual(2);
        if (last && !p.story.chapters!.frostcrown!.fails) { expect(map(o.spec), at).not.toBe(map(last)); if (o.spec.step !== 'boss') expect(o.spec.kind, at).not.toBe(last.kind); }
        if (seed % 3 === 2 && o.spec.step !== 'free' && rng.chance(0.4)) { book(p, c, o.spec, false); continue; } book(p, c, o.spec); won.push(o.spec);
      }
      expect(won.length, `${seed}: höchstens ein Lauf weniger, wenn sonst etwas doppelt käme`).toBeGreaterThanOrEqual(16); expect(won.length).toBeLessThanOrEqual(17); expect(won.filter((q) => q.step !== 'free').map((q) => q.id)).toEqual(STEPS.map((s) => s.t.id)); if (!seed) expect(new Set(won.map((q) => q.id)).size, 'nichts kommt wieder').toBe(won.length);
    }
  });
  it('vor jedem Schritt sagt jemand, warum, und Reesa, wohin; nichts bleibt ungesagt', () => {
    const { p, c } = hero(), list = Object.values(talks).flat(), base = ['talk_veyra_frostway', 'talk_brannoc_frost', ...OLD.map((r) => `boss_${Regions.get(r).boss!}`)], met = new Set<string>(), look = () => { const f = new Set([...questFlags(p), ...base, ...(p.story.bosses.frost_nurse ? ['boss_frost_nurse'] : [])]); for (const t of list) if (gateOpen(t, f, f)) met.add(t.id); return f; }; look();
    while (!chapterView(p, 'frostcrown')!.done) { const v = chapterView(p, 'frostcrown')!; if (v.step!.due) { const f = look(); expect(idle.veyra!.some((l) => l.needs?.includes(`due_${v.step!.id}`) && gateOpen(l, f, f)), v.step!.id).toBe(true); } book(p, c, (v.offers.find((o) => o.wish) ?? v.offers[0]!).spec); look(); }
    expect([...met].sort()).toEqual(list.map((t) => t.id).sort()); for (const id of Object.keys(talks)) expect(HUB_NPCS.find((n) => n.id === id)!.talks.some((t) => t.id === talks[id]![0]!.id)).toBe(true);
    for (const t of list) for (const s of Object.values(t.steps)) expect(s.text.length, s.text).toBeLessThanOrEqual(240);
  });
  it('jeder geschaffte Abschnitt nennt seine Belohnung im Ergebnis', () => { const { p, c } = hero(), got: string[] = []; while (!chapterView(p, 'frostcrown')!.done) got.push(...book(p, c, chapterView(p, 'frostcrown')!.offers[0]!.spec).unlocked); for (const s of ch.stages) expect(got).toContain(`${s.perk!.name}: ${s.perk!.text}`); expect(buildSetup(p, c).story).toContain(doneFlag('frost_sled')); });
});

describe('Belohnungen der Abschnitte', () => {
  const at = (...done: string[]) => { const w = new World({ ...spec('frostcrown', 5) }), p = w.addPlayer({ ...setupFor(), story: done.map((d) => doneFlag(`frost_${d}`)) }); const cup = p.potions; w.step(); return { w, p, cup }; };
  const freeze = (...d: string[]) => { const { w, p } = at(...d), r = w.map.rooms.find((o) => o.type === 'camp')!; p.statuses = []; p.mem.cold = 0; for (let i = 0; i < 60; i++) { p.x = p.px = r.x + 7; p.z = p.pz = r.z; w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.step(); } return p.mem.cold as number; };
  it('Stiefel, Zunder, Schal und Suppe wirken nur bei dem, der sie hat', () => {
    expect(freeze('flags') / freeze()).toBeCloseTo(0.8, 1); expect(at('sled').p.potions).toBe(at().p.potions + 1); expect(at('sled').cup + 1).toBe(at('sled').p.potions);
    const a = at('gate'), b = at(); expect(a.w.has(a.p, 'warm')).toBe(true); expect(b.w.has(b.p, 'warm')).toBe(false); expect(at('things').p.mem.coldPerk.long - at().p.mem.coldPerk.long).toBe(10); expect(at('pass').p.mem.quick).toBe(2); expect(at().p.mem.quick).toBeUndefined();
  });
  it('anderswo ändern sie nichts', () => { const w = new World(spec('citadel', 5)), p = w.addPlayer({ ...setupFor(), story: ['flags', 'pass', 'gate', 'things', 'sled'].map((d) => doneFlag(`frost_${d}`)) }), cup = p.potions; w.step(); expect(p.potions).toBe(cup); expect(p.mem.coldPerk).toBeUndefined(); expect(p.mem.quick).toBeUndefined(); });
});

describe('Alte Stände', () => {
  it('wer Edda schon besiegt hat, hat das Kapitel hinter sich, reist frei und hört keine fremden Erinnerungen', () => {
    const { p, c } = hero(); p.story.bosses.frost_nurse = 'wanderer'; const v = chapterView(p, 'frostcrown')!; expect(v.done).toBe(true); expect(v.offers).toEqual([]); expect(questFor(p, 'frostcrown', 'wanderer')).toBeNull(); const f = new Set([...questFlags(p), 'boss_frost_nurse', 'boss_eclipse_heart', 'talk_veyra_frostway', 'talk_brannoc_frost']); for (const t of Object.values(talks).flat()) expect(gateOpen(t, f, f), t.id).toBe(false); expect(buildSetup(p, c).story).toContain('boss_frost_nurse' in p.story.flags ? 'boss_frost_nurse' : doneFlag('frost_sled'));
  });
  it('wer schon dort war, ohne sie zu besiegen, beginnt mit dem ersten Abschnitt; der Stand übersteht das Laden', () => {
    const { p, c } = hero(); expect(chapterView(p, 'frostcrown')).toMatchObject({ stage: 0, done: false }); for (let i = 0; i < 5; i++) book(p, c, chapterView(p, 'frostcrown')!.offers[0]!.spec); const q = repairProfile(JSON.parse(JSON.stringify(p))).profile; expect(q.story.chapters!.frostcrown).toEqual(p.story.chapters!.frostcrown);
  });
  it('der Film am Ende kommt auch nach dem Auftrag, aber nur beim ersten Sieg', () => {
    const s = (run: object) => ({ state: { run: { phase: 'victory', regionId: 'frostcrown', ...run }, actors: [{ kind: 'player', id: 1, defId: 'shade', look: {} }] } }) as never; expect(filmDue(s({ firstWin: true, quest: { step: 'boss', complete: true } }))?.id).toBe('f_close'); expect(filmDue(s({ quest: { step: 'boss', complete: true } }))).toBeNull(); expect(filmDue(s({ firstWin: true, quest: { step: 'free', complete: true } }))).toBeNull();
  });
});

describe('Karten und Läufe', () => {
  it('jeder Auftrag auf jedem Schauplatz: alles erreichbar, drei Ziele, Halvar nur dort, wo er hingehört', () => {
    for (const { t, step } of [...ch.stages.map((s) => ({ t: s.story, step: 'story' as const })), ...[...ch.pool, ch.wish!.quest].map((t) => ({ t, step: 'free' as const }))]) for (const site of t.sites) for (const seed of [7919, 15838]) {
      const m = generateLevel({ ...spec('frostcrown', seed), quest: { id: t.id, kind: t.kind, step, stage: 0, level: 27, site, ...(step === 'story' ? { long: true } : {}) } }), seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z), at = `${t.id} ${site} ${seed}`;
      for (const i of m.interactables) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.2), `${at} ${i.kind}`).toBe(true); expect(m.rooms.filter((r) => r.tags.some((v) => v.startsWith('mark:'))), at).toHaveLength(3); const den = m.rooms.filter((r) => r.tags.some((v) => v.startsWith('mini:'))); expect(den.length, at).toBe(t.chief ? 1 : 0); if (den[0]) expect(den[0].tags.some((v) => v.startsWith('mark:')), at).toBe(true);
      for (const [n, name] of (t.rooms ?? []).entries()) if (name) expect(m.rooms.find((r) => r.tags.includes(`mark:${n}`))!.name, at).toBe(name);
    }
  }, 240_000);
  it.each(STEPS.map((s, i) => [s.t.id, s, i] as const))('%s lässt sich zu Ende spielen', (_id, { t, level }, i) => {
    let r!: ReturnType<typeof playRun>; const goals: string[] = []; for (const seed of [11, 12, 13]) { goals.length = 0; r = playRun({ region: 'frostcrown', seed, cls: (['shade', 'guardian', 'soulcaller', 'arcanist'] as const)[i % 4]!, level: level + 1, boost: 1.6, maxMin: 25, quest: { id: t.id, kind: t.kind, step: t.kind === 'boss' ? 'boss' : 'story', stage: i, level, site: t.sites[seed % t.sites.length]!, long: true, ...(t.foe ? { foe: t.foe } : {}) }, watch: (w) => { const o = w.state.run.objective; if (goals.at(-1) !== o) goals.push(o); } }); expect(r.stuck, t.id).toBe(''); if (r.phase === 'victory') break; }
    expect(r.phase, JSON.stringify(goals.slice(-8))).toBe('victory'); expect(r.w.state.run.quest!.complete).toBe(true); if (t.then) expect(goals.some((g) => g.startsWith(t.then!)), t.then).toBe(true); if (t.chief) expect(r.w.mem.story ? [...Object.values(r.w.mem.story as Record<string, Set<string>>)].some((s) => s.has('boss_snow_warden')) : true).toBe(true);
  }, 240_000);
});
