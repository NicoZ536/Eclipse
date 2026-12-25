/** Die Kette hinauf in der gemeinsamen Mission: Tag, Startwert und Lasten bestimmt der Server; die Höhe kommt bei jedem Mitglied an und zieht mit um. */
import { describe, expect, it } from 'vitest';
import type { Handover } from '../src/contracts/social';
import type { Mission } from '../server/rooms/Expedition';
import { BURDENS, FASTEST, LEG, RING, dayOf, daySeed } from '../src/data/chain';
import { seal } from '../src/meta/saving/envelope';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet, unrest } from '../src/sim/world/quiet';
import { hero } from './ai.bot';
import { climb } from './climb.bot';
import { serve, settle, type Player, type Server } from './expeditions.rig';
import { setupFor, spec } from './helpers';
import { chainDone } from './meta.helpers';

/** Alles offen: Wer auf die Kette will, hat Nesrin besiegt */
const ready = async (s: Server, ...classes: Parameters<Server['player']>[0][]) => { const l: Player[] = []; for (const c of classes) { const p = await s.player(c), q = p.profile; q.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'skychain'] as never; q.story.unlockedDifficulties = ['wanderer', 'veteran']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'light_keeper'] as const) q.story.bosses[b] = 'wanderer'; chainDone(q); s.backend.accounts.get(p.account.id)!.envelope = seal(q, 1, 'x', 1); await p.load(); l.push(p); } return l; };
const open = async (s: Server, l: Player[], quest?: string) => { const m = await s.list.open(l[0]!.who(), l.slice(1).map((p) => p.who()), 'skychain', 'veteran', quest); if (typeof m === 'string') throw new Error(m); await settle(); return m as Mission; };
const go = async (...a: Parameters<typeof open>) => (await open(...a)).world.world;

describe('Aufbruch zur Kette', () => {
  it('Kette des Tages: Der Server setzt Tag und Startwert, immer auf Wanderer, und bucht jedem die Höhe', async () => {
    const s = serve(), l = await ready(s, 'guardian', 'shade'), day = dayOf(Date.now()), w = await go(s, l, 'day'); expect(w.state.spec).toMatchObject({ regionId: 'skychain', difficulty: 'wanderer', seed: daySeed(day), climb: { day } }); expect(w.state.run.climb).toMatchObject({ day, height: 0, burdens: [] });
    w.state.run.climb!.height = 6; w.endRun(true); await s.run(6); for (const p of l) expect(p.profile.story.climb, p.account.name).toMatchObject({ best: 6, day, top: 6, paid: 1 }); expect(s.errors).toEqual([]);
  });
  it('Freier Aufstieg: eigener Startwert und die gewählte Schwierigkeit; ein erfundener Tag vom Browser zählt nicht', async () => {
    for (const quest of [undefined, '2026-01-01', 'gibt_es_nicht']) { const s = serve(), l = await ready(s, 'guardian'), { spec: got } = (await go(s, l, quest)).state; expect(got.climb, String(quest)).toBeUndefined(); expect(got.difficulty).toBe('veteran'); expect(got.seed).not.toBe(daySeed('2026-01-01')); }
  });
  it('wer später dazukommt, bekommt nur, was er mit gelöst hat', async () => { const s = serve(), [a, b] = await ready(s, 'guardian', 'shade') as [Player, Player], m = await open(s, [a]); await s.run(0.5); const w = m.world.world; w.state.run.climb!.height = 7; b.hero = { ...b.hero }; m.enter([{ who: b.who(), beside: a.account.id, entry: `${m.id}.2` }]); await s.backend.openRun({ runId: `${m.id}.2`, region: 'skychain', difficulty: 'wanderer', seed: 1, startedAt: 1, players: [{ accountId: b.account.id, characterId: b.characterId }] }); await s.run(0.5); w.state.run.climb!.height = 10; w.endRun(true); await s.run(4); expect(a.profile.story.climb!.best).toBe(10); expect(b.profile.story.climb!.best).toBe(3); });
});

describe('Umzug eines Aufstiegs', () => {
  const day = '2026-12-24', start = (o: object = {}) => { const w = new World({ ...spec('skychain' as never, 4), ...o }), a = w.addPlayer({ ...setupFor('guardian'), level: 30 } as never); w.state.run.time = w.state.time = 900; return { w, a }; };
  const move = (w: World, id: number, forge?: (stages: any) => void) => { const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, id) })) as Handover; forge?.((raw.world as any).mem.stages); const h = readHandover(raw)!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(w.actor(id)!.setup!)); takeHandover(n, b, h, { repair: repairItem, known: new Set() }); return { n, b, h }; };
  const digest = (w: World) => ({ ...w.state.run.climb, pull: null, rest: null, at: w.mem.climb.at % RING, rests: w.mem.climb.rests, level: w.mem.level, reward: +w.mem.reward.toFixed(4), gates: w.state.gates.map((g) => g.closed), portal: w.state.interactables.filter((i) => i.kind === 'exit_portal' && i.roomId === (w.mem.climb.at - 1) % RING).length });
  it('auf jeder Höhe steht drüben derselbe Platz offen, und dort geht es weiter', () => {
    const seen = new Set<string>(); let last: { n: World; b: ReturnType<typeof hero> } | null = null, t = 0;
    const r = climb({ party: ['guardian'], seed: 21, home: 10, maxMin: 25, gear: 2, burdens: true, watch: (w) => { if (++t % 15 || !quiet(w) || w.mem.climb.phase !== 'walk') return; const key = `${w.state.run.climb!.height}/${w.mem.climb.at}`; if (seen.has(key)) return; seen.add(key); const { n, b } = move(w, w.players[0]!.id), was = digest(w); expect(digest(n), key).toEqual({ ...was, portal: was.portal }); if (w.state.run.climb!.height === 7) last = { n, b }; } });
    expect(r.stuck).toBe(''); expect(seen.size).toBeGreaterThanOrEqual(9); expect(last).not.toBeNull(); const { n, b } = last!; n.addCompanion(b.id, 'c_healer', b.level); const on = climb({ from: { w: n, heroes: [b] }, home: 10, maxMin: 25 }); expect(on.stuck).toBe(''); expect(on.height).toBeGreaterThan(7);
  }, 240000);
  it('dem Browser wird keine Höhe geglaubt, für die die Zeit nicht reicht, und keine erfundene Last', () => {
    const w = new World(spec('skychain', 5)); w.addPlayer(hero(w, 'guardian', 20, 1).setup!); w.state.time = w.state.run.time = 100;
    const { n } = move(w, w.players[0]!.id, (m) => { m.climb = { height: 500, burdens: ['taut', 'quatsch', 'crowd', 'chiefs', 'heavy', 'sharp', 'thirst'], rested: true, smiths: 99, lull: 9999 }; }), c = n.state.run.climb!; expect(c.height).toBe(Math.floor(100 / FASTEST)); expect(c.burdens.length).toBeLessThanOrEqual(4); expect(c.burdens.every((b) => BURDENS.some((x) => x.id === b))).toBe(true); expect(c.smiths).toBeLessThanOrEqual(4);
  });
  it('Höhe, Lasten, Ziel und Stärke der Gegner bleiben', () => {
    const { w, a } = start(), c = w.state.run.climb!; Object.assign(c, { height: 7, burdens: ['heavy'], rest: false, smiths: 1 }); Object.assign(w.mem.climb, { rests: 1, at: 9, phase: 'walk' }); const { n } = move(w, a.id);
    expect(n.state.run.climb).toMatchObject({ height: 7, burdens: ['heavy'], rest: false, smiths: 1 }); expect(n.mem.climb).toMatchObject({ at: 9, rests: 1, phase: 'walk' }); expect(n.mem.level).toBe(n.mem.climb.base + 3);
  });
  it('vor und nach dem Rastplatz stimmt das nächste Ziel; Erfundenes wird gestutzt', () => {
    const { w, a } = start(), c = w.state.run.climb!; c.height = LEG; Object.assign(w.mem.climb, { rests: 0, at: LEG + 1 }); expect(move(w, a.id).n.mem.climb.at).toBe(LEG + 1); Object.assign(w.mem.climb, { rests: 1, at: LEG + 2 }); expect(move(w, a.id).n.mem.climb.at).toBe(LEG + 2);
    const { n } = move(w, a.id, (m) => { m.climb = { height: 1e9, burdens: ['x', 'taut', 'taut'], smiths: 1e9, lull: 1e9 }; }); expect(n.state.run.climb!.height).toBeLessThanOrEqual(900 / 8); expect(n.state.run.climb!.burdens).toEqual(['taut']); expect(n.mem.climb.lull).toBeLessThan(200);
  });
  it('Tag des Aufstiegs geht mit, ein falscher nicht; mitten im Glied kommt niemand dazu', () => {
    const { w, a } = start({ seed: daySeed(day), climb: { day } }), { h } = move(w, a.id); expect(h.spec.day).toBe(day); expect(readHandover({ ...h, spec: { ...h.spec, day: 'gestern' } })!.spec.day).toBeUndefined(); expect(unrest(w)).toBe(null); w.mem.climb.phase = 'fight'; expect(unrest(w)).toBe('locked');
  });
});
