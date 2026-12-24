/** Die Kette hinauf im Raum: Tag, Startwert und Lasten bestimmt der Server; die Höhe kommt bei jedem Mitglied an. */
import { expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), CHAIN_READY: true }));
import { dayOf, daySeed } from '../src/data/chain';
import { seal } from '../src/meta/saving/envelope';
import { party, serve, settle, type Player, type Server } from './rooms.rig';

/** Alles offen: Wer auf die Kette will, hat das Herz der Eclipse besiegt */
const ready = async (s: Server, ...classes: Parameters<typeof party>[1][]) => { const l = await party(s, ...classes); for (const p of l) { const q = p!.profile; q.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'skychain'] as never; q.story.unlockedDifficulties = ['wanderer', 'veteran']; q.story.bosses = { hollow_stag: 'wanderer', fallen_guardian: 'wanderer', drowned_oracle: 'wanderer', ash_tyrant: 'wanderer', eclipse_heart: 'wanderer' }; s.backend.accounts.get(p!.account.id)!.envelope = seal(q, 9, 'x', 9); } return l; };
const start = async (s: Server, p: Player, o: { quest?: string; difficulty?: 'wanderer' | 'veteran' } = {}) => { const seat = s.room().seats.find((x) => x.account.id === p.account.id)!; seat.hero = { ...seat.hero, base: { ...seat.hero.base, regions: [...seat.hero.base.regions, 'skychain'], difficulties: ['wanderer', 'veteran'] } }; p.send({ t: 'start', region: 'skychain', difficulty: o.difficulty ?? 'wanderer', ...(o.quest ? { quest: o.quest } : {}) }); await settle(); };

it('Kette des Tages: Der Server setzt Tag und Startwert, immer auf Wanderer, und bucht jedem die Höhe', async () => {
  const s = serve(), [a, b] = await ready(s, 'guardian', 'shade'), day = dayOf(Date.now()); await start(s, a!, { quest: 'day', difficulty: 'veteran' }); const w = s.world(); expect(w.state.spec).toMatchObject({ regionId: 'skychain', difficulty: 'wanderer', seed: daySeed(day), climb: { day } }); expect(w.state.run.climb).toMatchObject({ day, height: 0, burdens: [] });
  w.state.run.climb!.height = 6; w.endRun(true); await s.run(3.6); for (const p of [a, b]) expect(p!.profile.story.climb, p!.account.name).toMatchObject({ best: 6, day, top: 6, paid: 1 });
});
it('Freier Aufstieg: eigener Startwert und die gewählte Schwierigkeit; ein erfundener Tag vom Browser zählt nicht', async () => {
  for (const quest of [undefined, '2026-01-01', 'gibt_es_nicht']) { const s = serve(), [a] = await ready(s, 'guardian'); await start(s, a!, { quest, difficulty: 'veteran' }); const { spec } = s.world().state; expect(spec.climb, String(quest)).toBeUndefined(); expect(spec.difficulty).toBe('veteran'); expect(spec.seed).not.toBe(daySeed('2026-01-01')); }
});
