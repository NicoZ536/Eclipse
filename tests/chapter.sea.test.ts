/** Kapitel Nebelmeer, Etappe für Etappe: Ablauf ohne Sackgasse, Belohnungen, Gespräche und die Heimkehr. Boot, Watt und Abläufe prüft chapter.sea.legs.test.ts, das Ende sea.finale.test.ts. */
import { describe, expect, it } from 'vitest';
import './helpers';
import { run, setupFor, spec } from './helpers';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { Rng } from '../src/core/rng';
import { CHAPTERS, doneFlag, questsOf } from '../src/data/chapters';
import { howOf } from '../src/data/chapters/kinds';
import { NPCS, npcById } from '../src/data/npcs';
import { usePace } from '../src/data/pace';
import { SEA } from '../src/data/stages';
import { mistsea as TALKS, mistseaIdle } from '../src/data/story/chapters/mistsea';
import { HOMECOMING } from '../src/data/story/sea';
import { gateOpen } from '../src/data/story/types';
import { chapterRuns, chapterView, questFlags } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { buildSetup } from '../src/meta/setup';
import { Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { knockDown } from '../src/sim/combat/downed';
import { siteOf } from '../src/sim/world/gen/sites';
import { SEA_PERK } from '../src/sim/world/sea/perks';
import { MISSIONS, specOf } from './missions.rules';

usePace(true);
const ch = CHAPTERS.mistsea!, all = questsOf(ch), BEFORE = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const;
const quest = (id: string, seed = 5) => specOf(MISSIONS.find((m) => m.id === id)!, seed);
const hero = () => { const p = newProfile(), c = newCharacter('Test', 'guardian'); c.level = 30; p.characters.push(c); p.activeCharacter = c.id; for (const r of BEFORE) p.story.bosses[Regions.get(r).boss!] = 'wanderer'; p.story.unlockedRegions = [...BEFORE, 'mistsea']; p.story.chapters = {}; return { p, c }; };
const book = (p: ProfileSave, c: CharacterSave, q: QuestSpec, complete = true) => { const need = q.kind === 'boss' ? 1 : 3; return applyRunResult(p, c, { regionId: siteOf(q.site)!.region, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, phase: 'victory', quest: { ...q, need, done: complete ? need : 1, complete, marks: [], what: '' }, ...(q.kind === 'boss' && complete ? { bossDown: true } : {}) } as unknown as RunState, { xp: 10, kills: 1, damage: 1, items: [], resources: {}, downs: 0 } as never, complete); };

describe('Ablauf des Kapitels', () => {
  it('beginnt sofort mit der Lotsenfahrt, davor bittet niemand Unbekanntes um etwas', () => { const v = chapterView(hero().p, 'mistsea')!; expect(v.step).toMatchObject({ id: 'sea_pilot', due: true }); expect(v.offers.map((o) => o.spec.id).sort()).toEqual(['sea_bottles', 'sea_pilot']); /* Ysolde wartet auf Flaschenpost, die Inseln kennt sie noch nicht */ });
  it('fünfzehn Läufe, fünf Schritte, jeder mit einer Belohnung; Level zwischen der Kette und der Unterstadt', () => {
    expect(chapterRuns('mistsea')).toBe(15); expect(ch.stages).toHaveLength(5); expect(all).toHaveLength(17); for (const s of ch.stages) { expect(s.perk!.text.length, s.name).toBeGreaterThan(20); expect(Object.values(SEA_PERK)).toContain(s.story.id); }
    const l = [...ch.stages.map((s) => s.level), ch.bossLevel]; expect(l).toEqual([...l].sort((a, b) => a - b)); expect(l[0]).toBe(SEA.level - 1); expect(l.at(-1)).toBe(SEA.level);
    const pool = ch.pool.map((q) => q.kind); for (const k of new Set(pool)) expect(pool.filter((o) => o === k).length, k).toBeLessThanOrEqual(2); expect(new Set(all.map((q) => q.why)).size).toBe(all.length);
    for (const q of all) { expect(q.why.length, q.id).toBeLessThanOrEqual(150); expect(howOf(q.kind, q).length).toBeGreaterThan(20); expect(npcById(q.by!), q.id).toBeTruthy(); }
  });
  it('führt immer zum Boss, gleich wie man wählt und wie oft man scheitert, und lässt immer eine Wahl', () => {
    for (let seed = 0; seed < 40; seed++) {
      const { p, c } = hero(), rng = new Rng(seed + 9), won: QuestSpec[] = []; let choice = 0;
      for (let i = 0; i < 60 && !chapterView(p, 'mistsea')!.done; i++) { const main = chapterView(p, 'mistsea')!.offers.filter((o) => !o.extra), o = seed ? rng.pick(main) : main[0]!; expect(main.length, `${seed}.${i}`).toBeGreaterThan(0); if (main.length > 1) choice++; if (seed % 3 === 2 && rng.chance(0.3)) { book(p, c, o.spec, false); continue; } book(p, c, o.spec); won.push(o.spec); }
      expect(chapterView(p, 'mistsea')!.done, `${seed}`).toBe(true); expect(won.filter((q) => q.step === 'story').map((q) => q.id)).toEqual(ch.stages.map((s) => s.story.id)); expect(choice, `${seed}`).toBeGreaterThan(5);
    }
  });
  it('jede Etappe nennt im Ergebnis ihre Belohnung', () => { const { p, c } = hero(), r = book(p, c, chapterView(p, 'mistsea')!.offers[0]!.spec); expect(r.unlocked.some((u) => u.startsWith('Onnos Suppenkanne: '))).toBe(true); expect(questFlags(p)).toContain(doneFlag('sea_pilot')); expect(buildSetup(p, c).story).toContain(doneFlag('sea_pilot')); });
  it('zu jedem Schritt spricht jemand, jede Bedingung ist erreichbar, und nach dem Ende ist davon nichts mehr offen', () => {
    const ids = new Set(NPCS.flatMap((n) => n.talks.map((t) => t.id))); for (const l of Object.values(TALKS)) for (const t of l) { expect(ids.has(t.id), t.id).toBe(true); for (const f of t.needs ?? []) expect(/^done_/.test(f) ? all.some((q) => doneFlag(q.id) === f) : ids.has(f), `${t.id} ${f}`).toBe(true); }
    for (const s of [...ch.stages.map((o) => o.story), ch.boss]) expect(mistseaIdle.veyra!.some((l) => l.needs?.includes(`due_${s.id}`)), s.id).toBe(true); for (const s of ch.stages) expect(Object.values(TALKS).flat().some((t) => t.needs?.includes(doneFlag(s.story.id))), s.name).toBe(true);
    const after = new Set(['boss_fleet_captain', ...all.map((q) => doneFlag(q.id)), 'talk_swantje_falk']); for (const l of Object.values(TALKS)) for (const t of l) expect(gateOpen(t, after, after), `${t.id} nach dem Ende`).toBe(false);
  });
});

describe('Belohnungen', () => {
  const sea = (...done: string[]) => { const w = new World(quest('sea_net')), p = w.addPlayer(setupFor('guardian', { story: done.map(doneFlag) })), q = w.addPlayer(setupFor('shade', { story: [] })); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); return { w, p, q }; };
  it('gelten nur für den, der sie hat', () => {
    const { w, p, q } = sea('sea_pilot', 'sea_net', 'sea_bells'), a = p.potions, b = q.potions; run(w, 0.5); expect([p.potions, q.potions]).toEqual([a + 1, b]);
    for (const h of [p, q]) w.status(h, 'root', 2); run(w, 1.1); expect([w.has(p, 'root'), w.has(q, 'root')]).toEqual([false, true]);
    for (const h of [p, q]) h.hp = h.stats.maxHp * 0.5; w.state.time = w.state.run.sea!.turn - 0.02; w.step(); w.step(); w.step(); expect(p.hp / p.stats.maxHp).toBeGreaterThan(0.6); expect(q.hp / q.stats.maxHp).toBeLessThan(0.55);
  });
  it('das Licht der drei Feuer richtet genau einmal je Lauf auf', () => { const { w, p, q } = sea('sea_beacon'); run(w, 0.2); knockDown(w, p); knockDown(w, q); w.step(); expect([p.downed, q.downed]).toEqual([false, true]); expect(p.hp / p.stats.maxHp).toBeCloseTo(0.4, 1); knockDown(w, p); w.step(); expect(p.downed).toBe(true); });
  it('der neue Kiel macht das Boot der ganzen Gruppe schneller und fester', () => { const go = (story: string[]) => { const w = new World(quest('sea_pilot')); w.addPlayer(setupFor('guardian', { story: [] })); w.addPlayer(setupFor('shade', { story })); run(w, 1.2); return [w.mem.seaSwift, w.mem.seaTough]; }; expect(go([])).toEqual([1, 1]); expect(go([doneFlag('sea_keel')])).toEqual([1.15, 0.5]); });
  it('in anderen Gebieten ändern sie nichts', () => { const w = new World(spec('woods', 5)), p = w.addPlayer(setupFor('guardian', { story: Object.values(SEA_PERK).map(doneFlag) })), n = p.potions; run(w, 1); expect(p.potions).toBe(n); knockDown(w, p); w.step(); expect(p.downed).toBe(true); });
  it('jeder geschaffte Schritt zündet auf der Leiste und am Himmel sein Feuer an', () => { for (const [done, lit] of [[[], 0], [['sea_net'], 1], [['sea_net', 'sea_bells'], 2], [['sea_net', 'sea_bells', 'sea_beacon'], 3]] as const) { const w = new World(quest('sea_crab')); w.addPlayer(setupFor('guardian', { story: done.map(doneFlag) })); run(w, 1.5); expect(w.state.run.sea!.lit, done.join()).toHaveLength(lit); } });
});

describe('Heimkehr', () => {
  const story = ['boss_fleet_captain', doneFlag('sea_beacon'), 'prolog_done'];
  it('beim ersten Heimkommen legen zwei Boote an, und wer im Gespräch vorkommt, steht am Steg', () => {
    const w = new World(spec('hub')), p = w.addPlayer(setupFor('guardian', { story })), home = Object.fromEntries(['veyra', 'corvin'].map((n) => { const i = w.state.interactables.find((o) => o.data.npc === n)!; return [n, { x: i.x, z: i.z }]; })), ev = run(w, 28), who = (n: string) => w.state.interactables.find((i) => i.data.npc === n)!;
    const boats = w.state.interactables.filter((i) => i.kind === 'convoy'); expect(boats).toHaveLength(2); expect(boats.every((i) => i.state === 2)).toBe(true); expect(ev.filter((e) => e.type === 'dialog' && e.dialog.id.startsWith(HOMECOMING.id))).toHaveLength(1);
    for (const n of ['veyra', 'corvin', 'swantje']) { expect(who(n), n).toBeTruthy(); expect(dist(who(n).x, who(n).z, p.x, p.z), n).toBeLessThan(7); } expect(w.isAlive(p)).toBe(true);
    // Danach gehen beide wieder an ihre Arbeit
    p.x = p.px = home.veyra!.x + 2; p.z = p.pz = home.veyra!.z; run(w, 0.2); for (const n of ['veyra', 'corvin']) expect(dist(who(n).x, who(n).z, home[n]!.x, home[n]!.z), n).toBeLessThan(0.1);
  });
  it('und danach nie wieder', () => { for (const s of [['prolog_done'], ['boss_fleet_captain', 'prolog_done'], [...story, HOMECOMING.id]]) { const w = new World(spec('hub')); w.addPlayer(setupFor('guardian', { story: s })); run(w, 2); expect(w.state.interactables.some((i) => i.kind === 'convoy'), s.join()).toBe(false); } });
});
