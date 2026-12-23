/** Auftragswahl über den Server: Es zählt das Kapitel der Leitung, verbucht wird je Mitglied. */
import { afterEach, beforeEach, expect, it } from 'vitest';
import { usePace } from '../src/data/pace';
import { chapterView } from '../src/meta/chapters';
import type { ChapterSave } from '../src/contracts/meta';
import { depart, party, serve, settle, type Player, type Server } from './rooms.rig';

beforeEach(() => usePace(true)); afterEach(() => usePace());
const offers = (p: Player) => chapterView(p.profile, 'woods')!.offers.map((o) => o.spec), quest = (s: Server) => s.world().state.spec.quest;
const start = async (p: Player, o: { quest?: string; difficulty?: 'wanderer' | 'veteran' } = {}) => { p.send({ t: 'start', region: 'woods', difficulty: o.difficulty ?? 'wanderer', ...(o.quest === undefined ? {} : { quest: o.quest }) }); await settle(); };
/** Kapitelstand im gespeicherten Profil setzen, bevor jemand dem Raum beitritt */
const lift = (s: Server, p: Player, woods: Partial<ChapterSave>, more: (q: Player['profile']) => void = () => {}) => { const q = p.profile; q.story.chapters = { woods: { stage: 0, free: 0, have: 0, fails: 0, n: 0, log: [], ...woods } }; more(q); s.backend.accounts.get(p.account.id)!.envelope = seal(q, 1, 'x', 1); };
const { seal } = await import('../src/meta/saving/envelope');

it('die Leitung wählt; alle spielen denselben Auftrag auf derselben Karte', async () => {
  const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), want = offers(a!)[1]!; expect(want.id).not.toBe(offers(a!)[0]!.id); await start(a!, { quest: want.id }); expect(quest(s)).toEqual(want); expect(s.world().state.run.quest).toMatchObject({ id: want.id, done: 0, complete: false });
  for (const p of [a!, b!]) expect(p.last('start')!.spec.quest).toEqual(want); expect(s.errors).toEqual([]);
});
it('unbekannte, fehlende und falsche Kennungen führen zum ersten Angebot', async () => {
  for (const id of ['woods_stag', 'gibt_es_nicht', '', undefined, 7 as never]) { const s = serve(), [a] = await party(s, 'guardian'), first = offers(a!)[0]!; await start(a!, { quest: id }); expect(quest(s), String(id)).toEqual(first); }
});
it('nur die Leitung bricht auf, Mitreisende können keinen Auftrag setzen', async () => { const s = serve(), [, b] = await party(s, 'guardian', 'shade'); await start(b!, { quest: offers(b!)[1]!.id }); expect(s.room().phase).toBe('hub'); });
it('höhere Grade sind freie Expeditionen', async () => {
  const s = serve(), a = s.player('guardian'); lift(s, a, { stage: 1 }, (q) => { q.story.bosses.fallen_guardian = 'wanderer'; q.story.unlockedDifficulties = ['wanderer', 'veteran']; }); a.connect(); a.send({ t: 'open', characterId: a.characterId, companion: 'c_healer' }); await settle(); a.send({ t: 'hub' }); await settle(); await s.run(0.2);
  await start(a, { quest: 'woods_fog', difficulty: 'veteran' }); expect(s.room().phase).toBe('run'); expect(quest(s)).toBeUndefined();
});
it('verbucht je Mitglied: Der Schritt zählt nur, wo er ansteht, den Lohn bekommen alle', async () => {
  const s = serve(), l = [s.player('guardian'), s.player('shade')]; lift(s, l[1]!, { stage: 3, free: 1 }); for (const p of l) p.connect(); l[0]!.send({ t: 'open', characterId: l[0]!.characterId, companion: 'c_healer' }); await settle(); l[1]!.send({ t: 'join', code: l[0]!.room!.code, characterId: l[1]!.characterId, companion: 'c_guardian' }); await settle(); l[1]!.send({ t: 'ready', v: true }); await settle(); l[0]!.send({ t: 'hub' }); await settle(); await s.run(0.2);
  const w = await depart(s, l[0]!), id = w.state.run.quest!.id; for (const p of w.players) w.lootOf(p.id).xp = 200; Object.assign(w.state.run.quest!, { done: 3, complete: true }); w.state.run.cleared.push(1); w.endRun(true); await s.run(6);
  const [a, b] = l.map((p) => ({ v: chapterView(p.profile, 'woods')!, sum: s.backend.unseen(p.account.id)[0]!.summary, p: p.profile })); expect([a!.sum.quest, b!.sum.quest].map((q) => [q!.id, q!.complete])).toEqual([[id, true], [id, true]]); expect(a!.v).toMatchObject({ stage: 0, free: 1 }); expect(b!.v).toMatchObject({ stage: 3, free: 1 });
  for (const x of [a!, b!]) { expect(x.sum.xpGained).toBeGreaterThan(0); expect(x.p.story.bosses).toEqual({}); }
});
it('ein Rückweg führt in das frühere Gebiet und zählt im Kapitel, das ihn vergibt; ohne Kennung bleibt es bei der freien Wahl dort', async () => {
  const s = serve(), a = s.player('guardian'); lift(s, a, { stage: 4 }, (q) => { q.story.bosses.hollow_stag = 'wanderer'; q.story.unlockedRegions = ['woods', 'valtheris']; q.characters[0]!.level = 8; }); a.connect(); a.send({ t: 'open', characterId: a.characterId, companion: 'c_healer' }); await settle(); a.send({ t: 'hub' }); await settle(); await s.run(0.2);
  const o = chapterView(a.profile, 'valtheris')!.offers.find((x) => x.region !== 'valtheris')!; expect(o.region).toBe('woods'); await start(a, { quest: o.spec.id }); expect(s.room().phase).toBe('run'); expect(s.world().state.spec.regionId).toBe('woods'); expect(quest(s)).toEqual(o.spec); expect(o.spec.chapter).toBe('valtheris');
  const w = s.world(); await s.run(1); Object.assign(w.state.run.quest!, { done: 3, complete: true }); w.state.run.cleared.push(1); w.endRun(true); await s.run(6);
  expect(chapterView(a.profile, 'valtheris')).toMatchObject({ stage: 0, free: 1 }); expect(a.profile.story.chapters!.woods).toMatchObject({ stage: 4, n: 0 }); expect(s.errors).toEqual([]);
});
it('Aus: Der Server kennt keine Aufträge, auch wenn ein Gerät einen nennt', async () => { usePace(false); const s = serve(), [a] = await party(s, 'guardian'); await start(a!, { quest: 'woods_fog' }); expect(s.room().phase).toBe('run'); expect(quest(s)).toBeUndefined(); expect(a!.profile.story.chapters).toBeUndefined(); });
