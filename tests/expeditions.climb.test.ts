/** Die Kette hinauf in der gemeinsamen Mission: Tag, Startwert und Lasten bestimmt der Server, die Höhe kommt bei jedem an, und ein allein begonnener Aufstieg zieht richtig um. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), CHAIN_READY: true }));
import type { Handover } from '../src/contracts/social';
import { BURDENS, dayBurdens, dayOf, daySeed, FASTEST, RING } from '../src/data/chain';
import type { Mission } from '../server/rooms/Expedition';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet } from '../src/sim/world/quiet';
import { climb } from './climb.bot';
import { hero } from './ai.bot';
import { serve, type Player, type Server } from './expeditions.rig';
import { spec } from './helpers';

const go = async (s: Server, l: Player[], quest?: string, difficulty: 'wanderer' | 'veteran' = 'wanderer') => { for (const p of l) p.hero = { ...p.hero, base: { ...p.hero.base, regions: [...p.hero.base.regions, 'skychain'], difficulties: ['wanderer', 'veteran'] } }; const m = await s.list.open(l[0]!.who(), l.slice(1).map((p) => p.who()), 'skychain', difficulty, quest); if (typeof m === 'string') throw new Error(m); return m as Mission; };
describe('Aufbruch zur Kette', () => {
  it('Kette des Tages: Tag und Startwert vom Server, immer Wanderer, die Höhe wird jedem gebucht', async () => {
    const s = serve(), a = await s.player('guardian'), b = await s.player('shade'), day = dayOf(Date.now()), m = await go(s, [a, b], 'day', 'veteran'), w = m.world.world; expect(w.state.spec).toMatchObject({ regionId: 'skychain', difficulty: 'wanderer', seed: daySeed(day), climb: { day } }); expect(m.quest).toBe('day');
    w.state.run.climb!.height = 6; w.endRun(true); await s.run(4); for (const p of [a, b]) expect(p.profile.story.climb).toMatchObject({ best: 6, day, top: 6, paid: 1 }); expect(s.errors).toEqual([]);
  });
  it('freier Aufstieg: eigener Startwert, gewählte Schwierigkeit; erfundene Tage zählen nicht', async () => { for (const quest of [undefined, '2026-01-01', 'quatsch']) { const s = serve(), a = await s.player('guardian'), m = await go(s, [a], quest, 'veteran'); expect(m.world.world.state.spec.climb).toBeUndefined(); expect(m.difficulty).toBe('veteran'); } });
  it('wer später dazukommt, bekommt nur, was er mit gelöst hat', async () => { const s = serve(), a = await s.player('guardian'), b = await s.player('shade'), m = await go(s, [a]); await s.run(0.5); const w = m.world.world; w.state.run.climb!.height = 7; b.hero = { ...b.hero }; m.enter([{ who: b.who(), beside: a.account.id, entry: `${m.id}.2` }]); await s.backend.openRun({ runId: `${m.id}.2`, region: 'skychain', difficulty: 'wanderer', seed: 1, startedAt: 1, players: [{ accountId: b.account.id, characterId: b.characterId }] }); await s.run(0.5); w.state.run.climb!.height = 10; w.endRun(true); await s.run(4); expect(a.profile.story.climb!.best).toBe(10); expect(b.profile.story.climb!.best).toBe(3); });
});

const wrap = (g: object): Handover => JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...g })) as Handover, deps = { repair: repairItem, known: new Set<string>() };
const move = (w: World, change: (h: Handover) => void = () => {}) => { const raw = wrap(giveHandover(w, w.players[0]!.id)); change(raw); const h = readHandover(raw)!, n = new World({ ...w.state.spec, ...(h.spec.climb ? { climb: h.spec.climb } : {}) }, w.map), b = n.addPlayer(structuredClone(w.players[0]!.setup!)); takeHandover(n, b, h, deps); return { n, b }; };
const digest = (w: World) => ({ ...w.state.run.climb, pull: null, rest: null, at: w.mem.climb.at % RING, rests: w.mem.climb.rests, level: w.mem.level, reward: +w.mem.reward.toFixed(4), gates: w.state.gates.map((g) => g.closed), portal: w.state.interactables.filter((i) => i.kind === 'exit_portal' && i.roomId === (w.mem.climb.at - 1) % RING).length });
describe('Umzug eines Aufstiegs', () => {
  it('auf jeder Höhe steht drüben derselbe Platz offen, und dort geht es weiter', () => {
    const seen = new Set<string>(); let last: { n: World; b: ReturnType<typeof hero> } | null = null, t = 0;
    const r = climb({ party: ['guardian'], seed: 21, home: 10, maxMin: 25, gear: 2, burdens: true, watch: (w) => { if (++t % 60 || !quiet(w) || w.mem.climb.phase !== 'walk') return; const key = `${w.state.run.climb!.height}/${w.mem.climb.at}`; if (seen.has(key)) return; seen.add(key); const { n, b } = move(w), was = digest(w); expect(digest(n), key).toEqual({ ...was, portal: was.portal }); if (w.state.run.climb!.height === 7) last = { n, b }; } });
    expect(r.stuck).toBe(''); expect(seen.size).toBeGreaterThanOrEqual(9); expect(last).not.toBeNull(); const { n, b } = last!; n.addCompanion(b.id, 'c_healer', b.level); const on = climb({ from: { w: n, heroes: [b] }, home: 10, maxMin: 25 }); expect(on.stuck).toBe(''); expect(on.height).toBeGreaterThan(7);
  }, 240000);
  it('dem Browser wird keine Höhe geglaubt, für die die Zeit nicht reicht, und keine erfundene Last', () => {
    const w = new World(spec('skychain', 5)); w.addPlayer(hero(w, 'guardian', 20, 1).setup!); w.state.time = w.state.run.time = 100;
    const { n } = move(w, (h) => { (h.world.mem as { climb: object }).climb = { height: 500, burdens: ['taut', 'quatsch', 'crowd', 'chiefs', 'heavy', 'sharp', 'thirst'], rested: true, smiths: 99, lull: 9999 }; }), c = n.state.run.climb!; expect(c.height).toBe(Math.floor(100 / FASTEST)); expect(c.burdens.length).toBeLessThanOrEqual(4); expect(c.burdens.every((b) => BURDENS.some((x) => x.id === b))).toBe(true); expect(c.smiths).toBeLessThanOrEqual(4);
  });
  it('Kette des Tages: Lasten folgen aus Datum und Höhe, ein falscher Startwert fällt durch', () => {
    const day = '2026-12-24', w = new World({ ...spec('skychain', daySeed(day)), climb: { day } }); w.addPlayer(hero(w, 'guardian', 20, 1).setup!); w.state.time = w.state.run.time = 2000;
    const { n } = move(w, (h) => { (h.world.mem as { climb: object }).climb = { height: 17, burdens: [], rested: false }; }); expect(n.state.run.climb).toMatchObject({ day, height: 17, burdens: dayBurdens(day).slice(0, 1) }); const raw = wrap(giveHandover(w, w.players[0]!.id)); for (const bad of [{ seed: 5 }, { difficulty: 'eclipse' }, { regionId: 'woods' }, { climb: { day: 'morgen' } }]) expect(readHandover({ ...raw, spec: { ...raw.spec, ...bad } })).toBeNull();
  });
});
