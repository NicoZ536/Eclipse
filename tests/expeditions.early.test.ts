/** „Am frühen Morgen“ über den Server: nur wenn der, der aufbricht, es darf; alle bekommen dieselbe Karte. Dazu der Umzug eines allein begonnenen Laufs. */
import { expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), MORNING_READY: true }));
import type { Handover } from '../src/contracts/social';
import type { Mission } from '../server/rooms/Expedition';
import { seal } from '../src/meta/saving/envelope';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { covers, isLit, setCover } from '../src/sim/world/light';
import { placeText } from '../src/ui/social/words';
import { setupFor, spec } from './helpers';
import { serve, settle, type Player } from './expeditions.rig';

async function begin(ready: boolean, quest?: string) {
  const s = serve(), a = await s.player('guardian'), b = await s.player('shade'); if (ready) { const q = a.profile; q.story.bosses.fallen_guardian = q.story.bosses.hollow_stag = q.story.bosses.eclipse_heart = q.story.bosses.house_steward = 'wanderer'; s.backend.accounts.get(a.account.id)!.envelope = seal(q, 1, 'x', 1); await a.load(); }
  const m = await s.list.open(a.who(), [b.who()], 'woods', 'wanderer', quest); if (typeof m === 'string') throw new Error(m); await settle(); expect(s.errors).toEqual([]); return { w: (m as Mission).world.world, all: [a, b] as Player[] };
}
it('öffnet den Morgen für alle, wenn der, der aufbricht, ihn erreicht hat', async () => {
  const { w, all } = await begin(true, 'early'); expect(w.state.spec.early).toBe(true); expect(w.state.spec.quest).toBeUndefined(); for (const p of all) expect(p.last('start')!.spec.early).toBe(true); expect(w.state.interactables.some((i) => i.kind === 'sun_cloth')).toBe(true);
});
it('ohne Wunsch bleibt es Nacht; ohne Fortschritt hilft auch der Wunsch nicht', async () => { expect((await begin(true)).w.state.spec.early).toBeUndefined(); expect((await begin(false, 'early')).w.state.spec.early).toBeUndefined(); });
it('beim Umzug auf den Server bleiben offene Plätze hell, Morgen und Gezählte gehen mit; Erfundenes nicht', () => {
  const w = new World({ ...spec('woods', 7), early: true }), a = w.addPlayer(setupFor('guardian', { level: 28 })); for (let i = 0; i < 30; i++) w.step(); w.state.run.discovered = w.map.rooms.map((r) => r.id); const c = covers(w)[0]!, far = covers(w)[1]!; setCover(w, c, true); w.state.run.rested = 3; w.lootOf(a.id).kills = 5;
  const move = (change: (h: Handover) => void = () => {}) => { const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, a.id) })) as Handover; change(raw); const h = readHandover(raw)!, n = new World({ ...spec('woods', 7), early: true }, w.map), b = n.addPlayer(structuredClone(a.setup!)); takeHandover(n, b, h, { repair: repairItem, known: new Set() }); return { h, n }; };
  const { h, n } = move(); expect(h.spec.early).toBe(true); expect(isLit(n, c.x, c.z)).toBe(true); expect(isLit(n, far.x, far.z)).toBe(false); expect(n.state.run).toMatchObject({ opened: 1, rested: 3 }); for (let i = 0; i < 30; i++) n.step(); expect(n.state.run.early).toMatchObject({ task: w.state.run.early!.task, need: w.state.run.early!.need });
  expect(move((x) => { x.run.rested = 9999; }).n.state.run.rested).toBeLessThanOrEqual(5);
});
it('die Gruppe liest, wohin es geht', () => { expect(placeText('woods', 'wanderer', 'early')).toBe('Die Verlorenen Wälder, am frühen Morgen'); });
