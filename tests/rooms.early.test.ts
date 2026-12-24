/** „Am frühen Morgen“ über den Server: nur wenn die Leitung es darf, und alle bekommen dieselbe Karte. */
import { expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), MORNING_READY: true }));
import { serve, settle, type Player } from './rooms.rig';
import type { MapSpec } from '../src/contracts/sim';
const beaten = (p: Player) => { const q = p.profile; q.story.bosses.fallen_guardian = q.story.bosses.hollow_stag = q.story.bosses.house_steward = 'wanderer'; return q; };
const { seal } = await import('../src/meta/saving/envelope');
async function begin(lead: boolean, quest?: string) {
  const s = serve(), a = s.player('guardian'), b = s.player('shade'); if (lead) s.backend.accounts.get(a.account.id)!.envelope = seal(beaten(a), 1, 'x', 1);
  a.connect(); b.connect(); a.send({ t: 'open', characterId: a.characterId, companion: 'c_healer' }); await settle(); b.send({ t: 'join', code: a.room!.code, characterId: b.characterId, companion: 'c_guardian' }); await settle(); b.send({ t: 'ready', v: true }); await settle(); a.send({ t: 'hub' }); await settle(); await s.run(0.2);
  a.send({ t: 'start', region: 'woods', difficulty: 'wanderer', ...(quest ? { quest } : {}) }); await settle(); expect(s.errors).toEqual([]); return { s, a, b };
}
it('öffnet den Morgen für alle, wenn die Leitung ihn erreicht hat', async () => {
  const { s, a, b } = await begin(true, 'early'), here: MapSpec = s.world().state.spec; expect(here.early).toBe(true); expect(here.quest).toBeUndefined(); for (const p of [a, b]) expect(p.last('start')!.spec.early).toBe(true);
  expect(s.world().map.interactables.some((i) => i.kind === 'sun_cloth')).toBe(true); await s.run(3); expect(s.world().state.run.early).toBeDefined(); expect(s.errors).toEqual([]);
});
it('ohne Wunsch bleibt es Nacht; ohne Fortschritt hilft auch der Wunsch nicht', async () => { expect((await begin(true)).s.world().state.spec.early).toBeUndefined(); expect((await begin(false, 'early')).s.world().state.spec.early).toBeUndefined(); });
