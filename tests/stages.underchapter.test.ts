/** Kapitel Unterstadt: Aufbau, Reihenfolge, Gespräche, Belohnungen je Abschnitt, alte Stände. Ausgeschaltet: tests/stages.off.test.ts. Zeiten und Härte: docs/befunde/kapitel-unterstadt.md */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { filmDue, filmFits } from '../src/app/chapterFilm';
import { Rng } from '../src/core/rng';
import { CHAPTERS, doneFlag, questsOf } from '../src/data/chapters';
import { MORNING, SEA, UNDER } from '../src/data/stages';
import { HUB_NPCS } from '../src/data/npcs';
import { undercity as talks, undercityIdle as idle } from '../src/data/story/chapters/undercity';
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
import { GROUND } from '../src/contracts/ids';
import { chimes, dinOf, hears, ringChime } from '../src/sim/world/noise';
import { setupFor, spec } from './helpers';
import { playRun } from './world.bot';

const ch = CHAPTERS.undercity!, all = questsOf(ch), OLD = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'mistsea'] as const, STEPS = [...ch.stages.map((s) => ({ t: s.story, level: s.level })), { t: ch.boss, level: ch.bossLevel }];
const hero = () => { const p = newProfile(), c = newCharacter('Test', 'shade'); c.level = 30; p.characters.push(c); p.activeCharacter = c.id; for (const r of OLD) p.story.bosses[Regions.get(r).boss!] = 'wanderer'; p.story.unlockedRegions = [...OLD, 'undercity']; p.story.chapters = {}; return { p, c }; };
const book = (p: ProfileSave, c: CharacterSave, q: QuestSpec, complete = true) => { const boss = q.kind === 'boss', need = boss ? 1 : 3; return applyRunResult(p, c, { regionId: siteOf(q.site)!.region, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, quest: { ...q, need, done: complete ? need : 1, complete, marks: [], what: '' }, ...(boss && complete ? { bossDown: true } : {}) } as unknown as RunState, { xp: 50, resources: {}, items: [], kills: 3, damage: 1, healing: 0, downs: 0 }, complete); };
const map = (q: QuestSpec) => siteOf(q.site)!.map;

describe('Kapitel Unterstadt', () => {
  it('hat fünf Abschnitte, 16 Läufe, 16 Aufträge und passt zwischen Nebelmeer und Morgenland', () => {
    expect(ch.stages).toHaveLength(5); expect(chapterRuns('undercity')).toBe(16); expect(all).toHaveLength(16); const l = [...ch.stages.map((s) => s.level), ch.bossLevel]; l.slice(1).forEach((x, i) => expect(x).toBeGreaterThanOrEqual(l[i]!)); expect(l[0]).toBe(SEA.level); expect(l.at(-1)).toBeLessThan(MORNING.level); expect(l).toContain(UNDER.level);
    for (const q of all) { expect(new Set(q.sites.map((s) => siteOf(s)!.map)).size, q.id).toBeGreaterThanOrEqual(2); for (const s of q.sites) expect(siteOf(s)!.region === 'undercity', `${q.id} ${s}`).toBe(!ch.back!.includes(q)); expect(q.why.length, q.id).toBeLessThanOrEqual(150); if (q.foe) expect(NAMED[q.foe]?.name, q.id).toBeTruthy(); }
    for (const k of ['id', 'name', 'why', 'won'] as const) expect(new Set(all.map((q) => q[k])).size, k).toBe(16); expect(new Set(all.map((q) => q.kind)).size, 'alle Arten kommen vor').toBe(10); for (const s of ch.stages) expect(s.perk!.text).toMatch(/Unterstadt/);
    const used = new Set(Object.entries(CHAPTERS).flatMap(([r, c]) => (r === 'undercity' ? [] : questsOf(c!).map((q) => q.kind)))); expect(used.has('bell'), 'der Glocke folgt man nur hier').toBe(false);
  });
  it('kommt immer zu Osric, gleich wie man wählt und wie oft man scheitert; nie zweimal dieselbe Art oder derselbe Grundriss', () => {
    for (let seed = 0; seed < 60; seed++) {
      const { p, c } = hero(), rng = new Rng(seed + 5), won: QuestSpec[] = []; for (let i = 0; i < 60 && !chapterView(p, 'undercity')!.done; i++) {
        const v = chapterView(p, 'undercity')!, main = v.offers.filter((o) => !o.extra), o = seed ? rng.pick(main) : main[0]!, last = won.at(-1), at = `${seed}.${i}: ${last?.id} ${last?.site} -> ${o.spec.id} ${o.spec.site}`; expect(v.offers.length, at).toBeGreaterThanOrEqual(2);
        if (last && !p.story.chapters!.undercity!.fails) { expect(map(o.spec), at).not.toBe(map(last)); if (o.spec.step !== 'boss') expect(o.spec.kind, at).not.toBe(last.kind); }
        if (seed % 3 === 2 && o.spec.step !== 'free' && rng.chance(0.4)) { book(p, c, o.spec, false); continue; } book(p, c, o.spec); won.push(o.spec);
      }
      expect(won, `${seed}`).toHaveLength(16); expect(won.filter((q) => q.step !== 'free').map((q) => q.id)).toEqual(STEPS.map((s) => s.t.id)); if (!seed) expect(new Set(won.map((q) => q.id)).size, 'höchstens einer kommt wieder').toBeGreaterThanOrEqual(14);
    }
  });
  it('vor jedem Schritt sagt jemand, warum, und Reesa, wohin; nichts bleibt ungesagt', () => {
    const { p, c } = hero(), list = Object.values(talks).flat(), base = ['talk_ysolde_underway', ...OLD.map((r) => `boss_${Regions.get(r).boss!}`)], met = new Set<string>(), look = () => { const f = new Set([...questFlags(p), ...base, ...(p.story.bosses.councilman ? ['boss_councilman'] : [])]); for (const t of list) if (gateOpen(t, f, f)) met.add(t.id); return f; }; look();
    while (!chapterView(p, 'undercity')!.done) { const v = chapterView(p, 'undercity')!; if (v.step!.due) { const f = look(); expect(idle.veyra!.some((l) => l.needs?.includes(`due_${v.step!.id}`) && gateOpen(l, f, f)), v.step!.id).toBe(true); } book(p, c, (v.offers.find((o) => o.wish) ?? v.offers[0]!).spec); look(); }
    expect([...met].sort()).toEqual(list.map((t) => t.id).sort()); for (const id of Object.keys(talks)) expect(HUB_NPCS.find((n) => n.id === id)!.talks.some((t) => t.id === talks[id]![0]!.id)).toBe(true);
    for (const t of list) for (const s of Object.values(t.steps)) expect(s.text.length, s.text).toBeLessThanOrEqual(240);
  });
  it('jeder geschaffte Abschnitt nennt seine Belohnung im Ergebnis', () => { const { p, c } = hero(), got: string[] = []; while (!chapterView(p, 'undercity')!.done) got.push(...book(p, c, chapterView(p, 'undercity')!.offers[0]!.spec).unlocked); for (const s of ch.stages) expect(got).toContain(`${s.perk!.name}: ${s.perk!.text}`); expect(buildSetup(p, c).story).toContain(doneFlag('cellar_walk')); });
});

describe('Belohnungen der Abschnitte', () => {
  const at = (region: 'undercity' | 'citadel', ...done: string[]) => { const w = new World(spec(region, 5)), p = w.addPlayer({ ...setupFor(), story: done.map((d) => doneFlag(`cellar_${d}`)) }); w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.map.ground.fill(GROUND.stone); return { w, p }; };
  const step = (...d: string[]) => { const { w, p } = at('undercity', ...d); p.vx = 4; return dinOf(w, p); }, roll = (...d: string[]) => { const { w, p } = at('undercity', ...d); p.action = { id: 'dodge', t: 0, phase: 'active' } as never; return dinOf(w, p); };
  it('Socken, Mantel, Klöppel, Trick und Brot wirken nur bei dem, der sie hat', () => {
    expect(step('knocks') / step()).toBeCloseTo(0.75, 2); expect(roll('walk') / roll()).toBeCloseTo(0.5, 2);
    const bell = (...d: string[]) => { const { w, p } = at('undercity', ...d), i = chimes(w)[0]!; ringChime(w, i, p); return i.data.t as number; }; expect(bell('bell') - bell()).toBe(3);
    const keeps = (...d: string[]) => { const { w, p } = at('undercity', ...d), f = w.spawnEnemy('cellar_dweller', p.x + 8, p.z); f.mem.ear = { [p.id]: w.state.time - 1.5 }; return hears(w, f, p); }; expect(keeps()).toBe(true); expect(keeps('crier')).toBe(false);
    const rest = (...d: string[]) => { const { w, p } = at('undercity', ...d); w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); p.hp = p.stats.maxHp * 0.5; const from = p.hp; for (let i = 0; i < 300; i++) { w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.step(); } return (p.hp - from) / p.stats.maxHp; }; expect(rest('oven') - rest()).toBeCloseTo(0.04, 1); expect(rest('oven')).toBeGreaterThan(rest() + 0.03);
  });
  it('anderswo ändern sie nichts', () => { const all = ['knocks', 'crier', 'bell', 'oven', 'walk'], { w, p } = at('citadel', ...all), q = at('citadel'); p.vx = q.p.vx = 4; expect(dinOf(w, p)).toBe(dinOf(q.w, q.p)); expect(p.mem.hush).toBeUndefined(); });
});

describe('Alte Stände', () => {
  it('wer Osric schon besiegt hat, hat das Kapitel hinter sich, reist frei und hört keine fremden Erinnerungen', () => {
    const { p, c } = hero(); p.story.bosses.councilman = 'wanderer'; const v = chapterView(p, 'undercity')!; expect(v.done).toBe(true); expect(v.offers).toEqual([]); expect(questFor(p, 'frostcrown', 'wanderer')).toBeNull(); const f = new Set([...questFlags(p), 'boss_councilman', 'boss_eclipse_heart', 'talk_ysolde_underway']); for (const t of Object.values(talks).flat()) expect(gateOpen(t, f, f), t.id).toBe(false); expect(buildSetup(p, c).story, 'die Belohnungen hat er trotzdem').toContain(doneFlag('cellar_walk'));
  });
  it('wer schon dort war, ohne sie zu besiegen, beginnt mit dem ersten Abschnitt; der Stand übersteht das Laden', () => {
    const { p, c } = hero(); expect(chapterView(p, 'undercity')).toMatchObject({ stage: 0, done: false }); for (let i = 0; i < 5; i++) book(p, c, chapterView(p, 'undercity')!.offers[0]!.spec); const q = repairProfile(JSON.parse(JSON.stringify(p))).profile; expect(q.story.chapters!.undercity).toEqual(p.story.chapters!.undercity);
  });
  it('der Film am Ende kommt auch nach dem Auftrag, aber nur beim ersten Sieg', () => {
    const s = (run: object) => ({ state: { run: { phase: 'victory', regionId: 'undercity', ...run }, actors: [{ kind: 'player', id: 1, defId: 'shade', look: {} }] } }) as never; expect(filmDue(s({ firstWin: true, quest: { step: 'boss', complete: true } }))?.id).toBe('u_close'); expect(filmDue(s({ quest: { step: 'boss', complete: true } }))).toBeNull(); expect(filmDue(s({ firstWin: true, quest: { step: 'free', complete: true } }))).toBeNull();
  });
});

describe('Karten und Läufe', () => {
  it('jeder Auftrag auf jedem Schauplatz: alles erreichbar, drei Ziele, Wenzel nur dort, wo er hingehört', () => {
    for (const { t, step } of [...ch.stages.map((s) => ({ t: s.story, step: 'story' as const })), ...[...ch.pool, ch.wish!.quest].map((t) => ({ t, step: 'free' as const }))]) for (const site of t.sites) for (const seed of [7919, 15838]) {
      const m = generateLevel({ ...spec('undercity', seed), quest: { id: t.id, kind: t.kind, step, stage: 0, level: 32, site, ...(step === 'story' ? { long: true } : {}) } }), seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z), at = `${t.id} ${site} ${seed}`;
      for (const i of m.interactables) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.2), `${at} ${i.kind}`).toBe(true); expect(m.rooms.filter((r) => r.tags.some((v) => v.startsWith('mark:'))), at).toHaveLength(3); const den = m.rooms.filter((r) => r.tags.some((v) => v.startsWith('mini:'))); expect(den.length, at).toBe(t.chief ? 1 : 0); if (den[0]) expect(den[0].tags.some((v) => v.startsWith('mark:')), at).toBe(true);
      for (const [n, name] of (t.rooms ?? []).entries()) if (name) expect(m.rooms.find((r) => r.tags.includes(`mark:${n}`))!.name, at).toBe(name);
    }
  }, 240_000);
  it.each(STEPS.map((s, i) => [s.t.id, s, i] as const))('%s lässt sich zu Ende spielen', (_id, { t, level }, i) => {
    let r!: ReturnType<typeof playRun>; const goals: string[] = []; for (const seed of [11, 12, 13]) { goals.length = 0; r = playRun({ region: 'undercity', seed, cls: (['shade', 'guardian', 'soulcaller', 'arcanist'] as const)[i % 4]!, level: 30, boost: 1.6, maxMin: 25, quest: { id: t.id, kind: t.kind, step: t.kind === 'boss' ? 'boss' : 'story', stage: i, level, site: t.sites[seed % t.sites.length]!, long: true, ...(t.foe ? { foe: t.foe } : {}) }, watch: (w) => { const o = w.state.run.objective; if (goals.at(-1) !== o) goals.push(o); } }); expect(r.stuck, t.id).toBe(''); if (r.phase === 'victory') break; }
    expect(r.phase, JSON.stringify(goals.slice(-8))).toBe('victory'); expect(r.w.state.run.quest!.complete).toBe(true); if (t.then) expect(goals.some((g) => g.startsWith(t.then!)), t.then).toBe(true); if (t.chief) expect(r.w.mem.story ? [...Object.values(r.w.mem.story as Record<string, Set<string>>)].some((s) => s.has('boss_town_crier')) : true).toBe(true);
  }, 240_000);
});
