/** Runas Wacht: Die Fischer leuchten im Nebel, und wer im Schlussgespräch redet, ist auch zu sehen, allein wie zu viert (data/quests/moments/mistsea_end). */
import { describe, expect, it } from 'vitest';
import './packs.all';
import './modelle.dateien';
import type { ClassId } from '../src/contracts/ids';
import '../src/data/quests/moments';
import { dist } from '../src/core/math';
import { SEA_TRUTH } from '../src/data/story/sea';
import { speakerGlyph } from '../src/ui/panels/dialog';
import { figureModel } from '../src/render/figures';
import { tickDerived } from '../src/net/replicate';
import { World } from '../src/sim/World';
import { MISSIONS, specOf } from './missions.rules';
import { setupFor, spec } from './helpers';

const CREW: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'];
/** Kampf bis zum Sieg; `talk` = wer das Gespräch gesehen hat */
function fight(w: World, n: number, seed: number, story: string[] = []) {
  const hs = CREW.slice(0, n).map((c) => w.addPlayer(setupFor(c, { story }))), c = w.map.arena!, talk = new Set<number>(); hs.forEach((h, k) => { h.stats.maxHp = h.hp = 1e8; const p = w.freeSpot(c.x + Math.sin(k * 1.6 + seed) * (3 + k * 3), c.z + Math.cos(k * 1.6 + seed) * (3 + k * 3), h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; }); w.mem.keysLeft = 0;
  const step = (sec: number, until: () => boolean = () => false) => { for (let i = 0; i < sec * 60 && !until(); i++) { for (const h of hs) h.hp = h.stats.maxHp; w.step(); for (const e of w.drain()) if (e.type === 'dialog' && e.dialog.title === SEA_TRUTH.title) talk.add(e.playerId); } }, boss = () => w.actor(w.state.run.bossId ?? 0)!; step(12, () => !!boss()?.boss); return { hs, talk, step, boss: boss() };
}
const runa = (seed: number) => new World(specOf(MISSIONS.find((m) => m.id === 'sea_runa')!, seed));

describe('Runa auf der „Morgenstern“', () => {
  it.each([1, 2, 4])('%i Helden: Sobald der Nebel kommt, leuchten die Fischer, und zum Gespräch stehen Runa und Swantje da', (n) => {
    for (const seed of [3, 8]) {
      const w = runa(seed), { hs, talk, step, boss } = fight(w, n, seed), at = `Startwert ${seed}`; expect(boss, at).toBeTruthy(); step(8);
      for (let k = 0; k < 14 && !boss.mem.fog; k++) { boss.hp = Math.min(boss.hp, boss.stats.maxHp * 0.28); step(2, () => !!boss.mem.fog); } step(9); const boats = w.state.interactables.filter((i) => i.kind === 'convoy'); expect(boats.length, at).toBeGreaterThan(1); expect(w.state.zones.filter((z) => z.look === 'signal_light' && z.ownerId === boss.id).length, at).toBeGreaterThan(1);
      for (let i = 0; i < 60 && !boss.dead; i++) { boss.statuses = []; w.damage(hs[0]!, boss, { amount: 1e9, flat: true, element: 'physical' }); step(1, () => boss.dead); } expect(boss.dead).toBe(true); step(9, () => talk.size === n); expect(talk.size, at).toBe(n); step(1);
      const s = w.state.interactables.find((i) => i.data.npc === 'swantje')!, body = w.state.actors.find((a) => a.defId === 'fleet_captain')!; expect(s, at).toBeTruthy(); expect(body, at).toBeTruthy(); const solid = w.state.interactables.filter((i) => i.kind === 'chest' || i.kind === 'exit_portal'); expect(solid.length).toBeGreaterThan(1);
      for (const [who, o] of [['Swantje', s], ['Runa', body]] as const) { expect(dist(o.x, o.z, hs[0]!.x, hs[0]!.z), `${at} ${who}`).toBeLessThan(5); for (const h of hs) expect(dist(o.x, o.z, h.x, h.z), `${at} ${who}`).toBeLessThan(9.5); for (const q of solid) expect(dist(o.x, o.z, q.x, q.z), `${at} ${who} ${q.kind}`).toBeGreaterThan(1.5); } expect(dist(s.x, s.z, body.x, body.z), at).toBeGreaterThan(1.9);
      step(20); expect(body.deadT, 'sie löst sich nicht auf, sondern bleibt bis zur Heimkehr').toBeLessThan(3); expect(w.state.actors).toContain(body);
      // Am Dienst zählt jedes Gerät die Zeit seit ihrem Sturz selbst weiter
      const there = { time: w.state.time, run: w.state.run, actors: [{ ...body, mem: {}, statuses: [] }], zones: [], pickups: [] } as unknown as World['state']; for (let i = 0; i < 20 * 60; i++) tickDerived(there, 1 / 60, hs[0]!.id); expect(there.actors.find((a) => a.id === body.id)!.deadT, 'auch auf den Geräten der Gruppe').toBeLessThan(3);
    }
  }, 180_000);
  it('jeder im Gespräch hat ein eigenes Zeichen und eine Gestalt', () => { const who = [...new Set(Object.values(SEA_TRUTH.steps).flatMap((s) => s.who || []))]; expect(who.sort()).toEqual(['Kapitänin Runa', 'Swantje']); expect(new Set(who.map((s) => speakerGlyph(s, 'talk'))).size).toBe(2); expect(figureModel('npc_swantje', null, 0.7).key).toBe('npc_swantje'); });
  it('erzählt nur beim ersten Mal und nur in ihrem Auftrag, wo auch Swantje dabei ist', () => {
    const again = runa(3), a = fight(again, 1, 3, [SEA_TRUTH.id]); for (let i = 0; i < 60 && !a.boss.dead; i++) { a.boss.statuses = []; again.damage(a.hs[0]!, a.boss, { amount: 1e9, flat: true, element: 'physical' }); a.step(1, () => a.boss.dead); } a.step(10); expect(a.talk.size).toBe(0);
    const open = new World(spec('mistsea', 5)), b = fight(open, 1, 5); for (let i = 0; i < 60 && !b.boss.dead; i++) { b.boss.statuses = []; open.damage(b.hs[0]!, b.boss, { amount: 1e9, flat: true, element: 'physical' }); b.step(1, () => b.boss.dead); } b.step(10); expect(b.talk.size).toBe(0);
  }, 60_000);
});
