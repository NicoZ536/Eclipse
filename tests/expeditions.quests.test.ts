/** Aufträge in der gemeinsamen Mission: Es zählt das Kapitel dessen, der aufbricht, verbucht wird je Spieler. Dazu der Umzug eines allein begonnenen Auftrags. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ChapterSave } from '../src/contracts/meta';
import type { Handover } from '../src/contracts/social';
import type { Mission } from '../server/rooms/Expedition';
import { CHAPTERS } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { chapterView, questFlags } from '../src/meta/chapters';
import { visiting } from '../src/meta/run';
import { seal } from '../src/meta/saving/envelope';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet, unrest } from '../src/sim/world/quiet';
import { playRun } from './world.bot';
import { setupFor, spec } from './helpers';
import { serve, settle, type Player, type Server } from './expeditions.rig';

beforeEach(() => usePace(true)); afterEach(() => usePace());
const offers = (p: Player) => chapterView(p.profile, 'woods')!.offers.map((o) => o.spec);
const go = async (s: Server, l: Player[], quest?: unknown, difficulty: 'wanderer' | 'veteran' = 'wanderer') => { const m = await s.list.open(l[0]!.who(), l.slice(1).map((p) => p.who()), 'woods', difficulty, quest as string); if (typeof m === 'string') throw new Error(m); await settle(); return (m as Mission).world.world; };
/** Kapitelstand im gespeicherten Profil setzen, bevor es losgeht */
const lift = async (s: Server, p: Player, woods: Partial<ChapterSave>, more: (q: Player['profile']) => void = () => {}) => { const q = p.profile; q.story.chapters = { woods: { stage: 0, free: 0, have: 0, fails: 0, n: 0, log: [], ...woods } }; more(q); s.backend.accounts.get(p.account.id)!.envelope = seal(q, 1, 'x', 1); await p.load(); };

describe('Aufbruch mit Auftrag', () => {
  it('wer aufbricht, wählt; alle spielen denselben Auftrag auf derselben Karte', async () => {
    const s = serve(), a = await s.player('guardian'), b = await s.player('shade'), want = offers(a)[1]!; expect(want.id).not.toBe(offers(a)[0]!.id); const w = await go(s, [a, b], want.id); expect(w.state.spec.quest).toEqual(want); expect(w.state.run.quest).toMatchObject({ id: want.id, done: 0, complete: false });
    for (const p of [a, b]) expect(p.last('start')!.spec.quest).toEqual(want); expect(s.errors).toEqual([]);
  });
  it('unbekannte, fehlende und falsche Kennungen führen zum ersten Angebot', async () => { for (const id of ['woods_stag', 'gibt_es_nicht', '', undefined, 7]) { const s = serve(), a = await s.player('guardian'), first = offers(a)[0]!; expect((await go(s, [a], id)).state.spec.quest, String(id)).toEqual(first); } });
  it('bricht ein anderer auf, gilt sein eigenes Kapitel', async () => { const s = serve(), a = await s.player('guardian'), b = await s.player('shade'); await lift(s, b, { stage: 1 }); const other = offers(b)[0]!; expect(offers(a).map((q) => q.stage)).not.toContain(other.stage); expect((await go(s, [b, a], other.id)).state.spec.quest).toEqual(other); });
  it('höhere Grade sind freie Expeditionen', async () => {
    const s = serve(), a = await s.player('guardian'); await lift(s, a, { stage: 1 }, (q) => { q.story.bosses.fallen_guardian = 'wanderer'; q.story.unlockedDifficulties = ['wanderer', 'veteran']; }); const w = await go(s, [a], 'woods_fog', 'veteran'); expect(w.state.run.phase).toBe('active'); expect(w.state.spec.quest).toBeUndefined();
  });
  it('verbucht je Mitglied: Der Schritt zählt nur, wo er ansteht, den Lohn bekommen alle', async () => {
    const s = serve(), l = [await s.player('guardian'), await s.player('shade')]; await lift(s, l[1]!, { stage: 3, free: 1 }); const w = await go(s, l), id = w.state.run.quest!.id; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); await s.run(0.3); for (const p of w.players) w.lootOf(p.id).xp = 200; Object.assign(w.state.run.quest!, { done: 3, complete: true }); w.state.run.cleared.push(1); w.endRun(true); await s.run(6);
    const [a, b] = l.map((p) => ({ v: chapterView(p.profile, 'woods')!, sum: p.unseen[0]!.summary, p: p.profile })); expect([a!.sum.quest, b!.sum.quest].map((q) => [q!.id, q!.complete])).toEqual([[id, true], [id, true]]); expect(a!.v).toMatchObject({ stage: 0, free: 1 }); expect(b!.v).toMatchObject({ stage: 3, free: 1 });
    for (const x of [a!, b!]) { expect(x.sum.xpGained).toBeGreaterThan(0); expect(x.p.story.bosses).toEqual({}); }
  });
  it('ein Rückweg führt in das frühere Gebiet und zählt im Kapitel, das ihn vergibt; ohne Kennung bleibt es dort eine freie Expedition', async () => {
    const make = async () => { const s = serve(), a = await s.player('guardian'); await lift(s, a, { stage: 4 }, (q) => { q.story.bosses.hollow_stag = 'wanderer'; q.story.unlockedRegions = ['woods', 'valtheris']; q.characters[0]!.level = 8; }); return { s, a }; };
    const { s, a } = await make(), o = chapterView(a.profile, 'valtheris')!.offers.find((x) => x.region !== 'valtheris')!; expect(o.region).toBe('woods'); expect(o.spec.chapter).toBe('valtheris'); const w = await go(s, [a], o.spec.id); expect(w.state.spec).toMatchObject({ regionId: 'woods', quest: o.spec });
    await s.run(1); Object.assign(w.state.run.quest!, { done: 3, complete: true }); w.state.run.cleared.push(1); w.endRun(true); await s.run(6);
    expect(chapterView(a.profile, 'valtheris')).toMatchObject({ stage: 0, free: 1 }); expect(a.profile.story.chapters!.woods).toMatchObject({ stage: 4, n: 0 }); expect(s.errors).toEqual([]);
    const free = await make(); expect((await go(free.s, [free.a])).state.spec.quest).toBeUndefined();
  });
  it('Boss zusammen besiegt, nur einer hatte ihn vor sich: Sein Kapitel ist zu Ende, das des Mitreisenden geht dort weiter, wo es stand', async () => {
    const s = serve(), a = await s.player('guardian'), b = await s.player('shade'), c = await s.player('arcanist'), n = CHAPTERS.woods!.stages.length; await lift(s, a, { stage: n }); await lift(s, b, { stage: 1 }); await lift(s, c, { stage: n }, (q) => { q.story.bosses.hollow_stag = 'wanderer'; });
    const w = await go(s, [a, b, c], 'woods_stag'); expect(w.state.spec.quest).toMatchObject({ id: 'woods_stag', step: 'boss' }); expect([a, b, c].map((p) => visiting(p.profile, w.state.run))).toEqual([false, true, false]); await s.run(0.3); for (const p of w.players) w.lootOf(p.id).xp = 200; Object.assign(w.state.run.quest!, { done: 1, complete: true }); w.state.run.bossDown = true; w.state.run.cleared.push(1); w.endRun(true); await s.run(6);
    for (const p of [a, b, c]) expect(p.unseen[0]!.summary.quest).toMatchObject({ id: 'woods_stag', complete: true }); const told = (p: Player) => questFlags(p.profile).filter((f) => f.startsWith('done_')).length;
    expect([a, b, c].map((p) => chapterView(p.profile, 'woods')!.done)).toEqual([true, false, true]); expect([a, b, c].map(told)).toEqual([n, 1, n]); expect(chapterView(b.profile, 'woods')).toMatchObject({ stage: 1 }); expect(b.profile.story.bosses).toEqual({}); expect(s.errors).toEqual([]);
  });
  it('Aus: Der Server kennt keine Aufträge, auch wenn ein Gerät einen nennt', async () => { usePace(false); const s = serve(), a = await s.player('guardian'), w = await go(s, [a], 'woods_fog'); expect(w.state.run.phase).toBe('active'); expect(w.state.spec.quest).toBeUndefined(); expect(a.profile.story.chapters).toBeUndefined(); });
});

describe('Umzug eines Auftrags', () => {
  const texts = CHAPTERS.woods!, all = [...texts.stages.map((s) => s.story), texts.boss, ...texts.pool], deps = { repair: repairItem, known: new Set<string>() };
  const quest = (id: string, site: string, o = {}) => { const t = all.find((x) => x.id === id)!; return { id, kind: t.kind, step: 'free' as const, stage: 0, level: 2, site, ...(t.foe ? { foe: t.foe } : {}), ...o }; };
  const pack = (w: World) => readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, w.players[0]!.id) })))!;
  const swap = (w: World, h: Handover = pack(w)) => { const a = w.players[0]!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); b.setup!.effects = b.setup!.effects.filter((e) => !e.id.startsWith('w_')); n.updateSetup(b.id, b.setup!); takeHandover(n, b, h, deps); return { n, b }; };
  it.each([['woods_fog', 'w_hang'], ['woods_cutters', 'w_moor'], ['woods_thorns', 'w_bach'], ['woods_greymaw', 'w_hoefe'], ['woods_herbs', 'w_grat'], ['woods_graves', 'w_see'], ['woods_flour', 'w_heimweg'], ['woods_stag', 'w_hirsch_2']])('%s: nach jedem Ziel umgezogen, zu Ende gespielt', (id, site) => {
    let moves = 0, last = -1; const r = playRun({ region: 'woods', seed: 7, cls: 'guardian', level: 5, maxMin: 14, boost: 1.6, quest: quest(id, site), move: (w) => {
      const q = w.state.run.quest!, at = id === 'woods_stag' ? w.state.run.cleared.length : q.done; if (at === last || at < 1 || q.complete || !quiet(w)) return null; last = at; moves++; const { n, b } = swap(w), v = n.state.run.quest!; expect([v.done, v.need, v.complete]).toEqual([q.done, q.need, false]); expect(v.marks.map((m) => m.done)).toEqual(q.marks.map((m) => m.done)); expect(n.state.interactables.filter((i) => i.kind === 'exit_portal').length).toBe(w.state.interactables.filter((i) => i.kind === 'exit_portal').length);
      expect(n.state.interactables.filter((i) => i.kind === 'npc' && i.data.freed).length).toBe(w.state.interactables.filter((i) => i.kind === 'npc' && i.data.freed).length); n.addCompanion(b.id, 'c_healer', b.level); return { w: n, heroes: [b] };
    } }); expect(r.phase, r.stuck).toBe('victory'); expect(r.w.state.run.quest).toMatchObject({ complete: true }); expect(moves).toBeGreaterThanOrEqual(1);
  });
  const fresh = (o = {}) => { const w = new World({ ...spec('woods', 3), quest: quest('woods_thorns', 'w_bach', o) }); w.addPlayer(setupFor()); return w; };
  it('glaubt weder unbesuchte Ziele noch einen fertigen Auftrag', () => {
    const h = pack(fresh()); h.run.quest = { done: [0, 1, 2], note: 9 }; expect(swap(fresh(), h).n.state.run.quest).toMatchObject({ done: 0, complete: false }); h.run.discovered = fresh().map.rooms.map((r) => r.id); expect(swap(fresh(), h).n.state.run.quest).toMatchObject({ done: 2, complete: false });
    for (const odd of [null, 7, { done: 'x' }, { done: [null, 'a', -1, 99, 0.5] }]) { h.run.quest = odd as never; expect(swap(fresh(), h).n.state.run.quest!.done).toBe(0); }
  });
  it('gibt Reesas Hilfe kein zweites Mal', () => { const w = fresh({ help: true }); for (let i = 0; i < 30; i++) w.step(); const { n, b } = swap(w), had = b.potions; for (let i = 0; i < 60; i++) n.step(); expect(b.potions).toBe(had); expect(n.drain().some((e) => e.type === 'dialog' && e.dialog.title === 'Reesas Hilfe')).toBe(false); });
  it('im letzten Akt kommt niemand mehr dazu', () => { const w = fresh(); expect(unrest(w)).toBeNull(); w.mem.chase = 2; expect(unrest(w)).toBe('boss'); w.mem.chase = undefined; w.state.run.quest!.complete = true; expect(quiet(w)).toBe(false); });
  it('nimmt nur an, was im eigenen Kapitel zur Wahl steht', async () => {
    const s = serve(), a = await s.player('guardian'), mine = offers(a)[0]!, make = (id?: string) => { const w = new World({ ...spec('woods', 3), quest: mine }); w.addPlayer(structuredClone(a.hero.setup)); const h = pack(w); h.characterId = a.characterId; h.rev = 0; h.openRun = `r${id}`; if (id) h.spec.quest = id; return h; };
    expect(await s.list.adopt(a.who(), [], make('woods_stag'))).toMatch(/konnte nicht umziehen/); const m = await s.list.adopt(a.who(), [], make()); expect((m as Mission).world.world.state.spec.quest).toEqual(mine); expect(s.errors).toEqual([]);
  });
});
