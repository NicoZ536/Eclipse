/** Höhepunkte der sieben Aufträge aus Paket X3: Jeder tritt in der Lage ein, für die er gedacht ist, und trifft nur Gegner. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { questText } from '../src/data/chapters';
import { World } from '../src/sim/World';
import { startFight } from '../src/sim/world/api';
import { compose } from '../src/sim/world/encounters';
import { endRoom, markDone, markRooms, questOf } from '../src/sim/world/quests';
import { setupFor, spec } from './helpers';

const start = (id: string) => {
  const t = questText(id)!, w = new World({ ...spec('ashlands', 11), quest: { id, kind: t.kind, step: 'free', stage: 0, level: 18, site: `q_${id}`, ...(t.foe ? { foe: t.foe } : {}) } }), p = w.addPlayer(setupFor('guardian')); p.hp = p.stats.maxHp = 1e7;
  const said: string[] = [], run = (s: number, until?: () => boolean) => { for (let i = 0; i < s * 60 && !until?.(); i++) { w.step(1 / 60); for (const e of w.drain()) if (e.type === 'toast') said.push(e.text); } }, go = (at: { x: number; z: number }) => { const s = w.freeSpot(at.x, at.z, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; };
  const foes = () => w.state.actors.filter((a) => a.team === 'foes' && !a.dead), slay = () => { for (const e of foes()) w.damage(null, e, { amount: 1e7, flat: true, element: 'physical' }); };
  run(0.5); return { w, p, said, run, go, foes, slay, heard: (part: string) => said.some((s) => s.includes(part)) };
};
/** Zwei Wellen in diesem Raum, die erste ist schon besiegt */
function lastWave(g: ReturnType<typeof start>, room: { id: number; x: number; z: number }) {
  g.go(room); for (const r of g.w.map.rooms) g.w.mem.spawned[r.id] = true; startFight(g.w, room.id, { kind: 'ambush', waves: [compose(g.w, 3, 0.4), compose(g.w, 6, 0.4)] }); g.run(1.2); g.slay(); g.run(3, () => g.foes().length > 1);
}

describe('Höhepunkte in der letzten Welle', () => {
  it.each([['ash_bandages', 'Zeltplane', 'stun'], ['ash_salt', 'Salzkruste', 'root']] as const)('%s hält die Gegner fest', (id, word, status) => {
    const g = start(id); lastWave(g, id === 'ash_salt' ? endRoom(g.w) : markRooms(g.w).at(-1)!); g.run(4, () => g.heard(word)); expect(g.heard(word)).toBe(true); expect(g.foes().some((e) => g.w.has(e, status))).toBe(true); expect(g.w.has(g.p, status)).toBe(false);
  });
  it('ash_cellar: Betrunkene schlagen aufeinander ein, der Held bleibt heil', () => {
    const g = start('ash_cellar'); lastWave(g, endRoom(g.w)); g.run(4, () => g.heard('Riesenfass')); expect(g.heard('Riesenfass')).toBe(true); const e = g.foes(); for (const a of e) { a.x = a.px = e[0]!.x + 1; a.z = a.pz = e[0]!.z; }
    const share = e.map((a) => a.hp / a.stats.maxHp); g.go({ x: g.w.map.spawn.x, z: g.w.map.spawn.z }); g.run(4); expect(e.some((a, i) => a.hp / a.stats.maxHp < share[i]! - 0.01)).toBe(true);
  });
});
describe('Höhepunkte aus der Lage heraus', () => {
  it('ash_jester: Er wechselt die Maske, und nur weinend ist er verwundbar', () => {
    const g = start('ash_jester'); markDone(g.w, 0); markDone(g.w, 1); g.w.mem.hunt = { at: 2, id: 0, gone: 0, share: 0.33 }; g.go(markRooms(g.w)[2]!); const prey = () => g.w.actor(g.w.state.run.bossId ?? 0);
    g.run(6, () => !!prey()?.name.includes('lachende')); expect(prey()!.name).toBe('Der lachende Hofnarr'); expect(g.w.has(prey()!, 'haste')).toBe(true); g.run(9, () => prey()!.name.includes('weinende')); expect(g.w.has(prey()!, 'vulnerable')).toBe(true); expect(g.heard('weinende Maske')).toBe(true);
  });
  it('ash_treasure: Auf dem letzten Stück wirft Corvin Blechmünzen, und die Verfolger bücken sich', () => {
    const g = start('ash_treasure'); g.run(1); for (const n of [0, 1, 2]) markDone(g.w, n); const c = g.w.actor(g.w.mem.escort.id)!; for (const k of [-2, 2]) g.w.spawnEnemy('lost', c.x + k, c.z + 2, { level: 18, look: 'none', roomId: -1 });
    g.run(4, () => g.heard('Corvin wirft')); expect(g.heard('Corvin wirft')).toBe(true); expect(g.foes().filter((e) => g.w.has(e, 'stun')).length).toBeGreaterThan(1);
  });
  it('ash_telescope: Ab der vierten Welle treffen Sternschnuppen die Angreifer', () => {
    const g = start('ash_telescope'), r = markRooms(g.w)[2]!; g.go(g.w.map.spawn); g.w.mem.hold = { ...(g.w.mem.hold ?? {}), id: 0, help: 0, spare: 2, share: 1, lit: false, wood: 1, pile: 0, wave: 4, from: [], until: 0, ways: [], won: false, glow: 0, last: 0 };
    const e = g.w.spawnEnemy('cursed_knight', r.x, r.z, { level: 18, look: 'none', roomId: r.id }); g.run(5); expect(g.heard('Sternschnuppen')).toBe(true); expect(e.hp / e.stats.maxHp).toBeLessThan(0.95);
  });
  it('ash_bricks: Im Regen bleiben die Verfolger im Lehm stecken', () => {
    const g = start('ash_bricks'); g.go(markRooms(g.w)[2]!); g.w.mem.chase = 99; g.run(1); const e = g.w.spawnEnemy('lost', g.p.x + 0.8, g.p.z, { level: 18, look: 'none', roomId: -1 }); g.run(1.5, () => g.w.has(e, 'root')); expect(g.heard('Es regnet')).toBe(true); expect(g.w.has(e, 'root')).toBe(true); expect(questOf(g.w).complete).toBe(false); expect(g.w.has(g.p, 'root')).toBe(false);
  });
});
