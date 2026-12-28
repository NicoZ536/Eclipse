/** Der große Nagel: Wer im Schlussgespräch redet, ist auch zu sehen, allein wie zu viert (data/quests/moments/skychain). */
import { describe, expect, it } from 'vitest';
import './packs.all';
import './modelle.dateien';
import type { ClassId } from '../src/contracts/ids';
import '../src/data/quests/moments';
import { dist } from '../src/core/math';
import { figureModel } from '../src/render/figures';
import { World } from '../src/sim/World';
import { setupFor, spec } from './helpers';

const CREW: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'], cast = (w: World) => w.state.interactables.filter((i) => i.kind === 'npc');
describe('Arnulf am großen Nagel', () => {
  it.each([1, 2, 4])('%i Helden: Brannoc kommt mit dem Zeichen, und zum Gespräch stehen alle drei da, frei von Truhe und Portal', (n) => {
    for (const seed of [3, 8, 21]) {
      const w = new World({ ...spec('skychain', seed), quest: { id: 'chain_nail', kind: 'boss', step: 'boss', stage: 5, level: 30, site: 'q_chain_nail', foe: 'chain_father' } as never }), hs = CREW.slice(0, n).map((c) => w.addPlayer(setupFor(c))), c = w.map.arena!, talk = new Set<number>();
      hs.forEach((h, k) => { h.stats.maxHp = h.hp = 1e8; const p = w.freeSpot(c.x + Math.sin(k * 1.6 + seed) * (3 + k * 3), c.z + Math.cos(k * 1.6 + seed) * (3 + k * 3), h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; }); w.mem.keysLeft = 0;
      const step = (sec: number, until: () => boolean) => { for (let i = 0; i < sec * 60 && !until(); i++) { for (const h of hs) h.hp = h.stats.maxHp; w.step(); for (const e of w.drain()) if (e.type === 'dialog' && e.dialog.title === 'Auf dem großen Nagel') talk.add(e.playerId); } };
      step(12, () => !!w.actor(w.state.run.bossId ?? 0)?.boss); const boss = w.actor(w.state.run.bossId ?? 0)!; expect(boss, `Startwert ${seed}`).toBeTruthy(); step(8, () => false); for (let i = 0; i < 12 && !cast(w).length; i++) { boss.hp = Math.min(boss.hp, boss.stats.maxHp * 0.25); step(1, () => cast(w).length > 0); } step(2.5, () => false);
      expect(cast(w).map((i) => i.data.npc).sort()).toEqual(['brannoc', 'frauke']); expect(w.state.interactables.some((i) => i.data.look === 'sun_link'), 'das Zeichen').toBe(true); const b = cast(w).find((i) => i.data.npc === 'brannoc')!; expect(dist(b.x, b.z, boss.x, boss.z)).toBeLessThan(5);
      for (let i = 0; i < 40 && !boss.dead; i++) { boss.statuses = []; w.damage(hs[0]!, boss, { amount: 1e9, flat: true, element: 'physical' }); step(1, () => boss.dead); } expect(boss.dead).toBe(true); for (let i = 0; i < 6; i++) w.spawnSummon('lost_soul', hs[n - 1]!, hs[n - 1]!.x + Math.sin(i) * 2, hs[n - 1]!.z + Math.cos(i) * 2); step(8, () => talk.size === n); expect(talk.size, `Startwert ${seed}`).toBe(n); step(1, () => false);
      expect(w.state.actors.filter((a) => a.kind === 'summon' && !a.dead), 'Beschworene verdecken niemanden').toEqual([]);
      const l = cast(w); expect(l.map((i) => i.data.npc).sort()).toEqual(['arnulf', 'brannoc', 'frauke']); const solid = w.state.interactables.filter((i) => i.kind === 'chest' || i.kind === 'exit_portal'); expect(solid.length).toBeGreaterThan(1);
      for (const i of l) { const at = `${seed} ${i.data.npc}`; for (const h of hs) expect(dist(i.x, i.z, h.x, h.z), at).toBeLessThan(9); expect(dist(i.x, i.z, hs[0]!.x, hs[0]!.z), at).toBeLessThan(4.6); for (const q of solid) expect(dist(i.x, i.z, q.x, q.z), `${at} ${q.kind}`).toBeGreaterThan(1.5); for (const o of l) if (o !== i) expect(dist(i.x, i.z, o.x, o.z), at).toBeGreaterThan(1.3); }
    }
  }, 120000);
  it('Arnulf und Frauke haben eine friedliche Gestalt', () => { for (const id of ['npc_arnulf', 'npc_frauke']) expect(figureModel(id, null, 0.7).key).toBe(id); });
});
