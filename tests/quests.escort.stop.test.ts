/** Geleit: Der Schützling sucht sich am Ziel einen Haltepunkt, den er auch erreicht. Aus mancher Nische zwischen Requisiten kommt man heraus, aber nicht hinein; dort blieb er stehen, und der Auftrag hing. */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { setupFor, spec } from './helpers';
import { usePace } from '../src/data/pace';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { markRooms } from '../src/sim/world/quests';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { NAME } from '../src/data/quests/escort';

beforeAll(() => usePace(true)); afterAll(() => usePace());
// Startwerte, bei denen es vorher hing; der erste stammt aus dem Durchspielen von Kapitel 2
it.each([['v_koenig', 1366094366, 1], ['v_oben', 7919, 0], ['v_oben', 7919, 1], ['v_oben', 7919, 2], ['v_oben', 15838, 0], ['v_oben', 15838, 1], ['v_gassen', 15838, 0]] as const)('Brannoc erreicht seine Werkstatt auf %s (%i, Ziel %i)', (site, seed, k) => {
  const s: Parameters<typeof generateLevel>[0] = { ...spec('valtheris', seed), quest: { id: 'valtheris_tools', kind: 'escort', step: 'free', stage: 1, level: 7, site, beats: ['guard', 'guard', 'guard'] /* hier geht es nur um den Haltepunkt, nicht um Kämpfe */ } }, m = generateLevel(s), w = new World(s, m), a = w.addPlayer(setupFor('guardian')); w.step(1 / 60);
  const e = w.mem.escort as { id: number; leg: number; task: number; fought: boolean; here: number }, g = w.actor(e.id)!, q = w.state.run.quest!, room = markRooms(w)[k]!, at = w.freeSpot(room.x, room.z, 0.5, room), by = w.freeSpot(at.x + 1, at.z + 1, 0.5, at);
  q.marks.forEach((x, i) => { x.done = i < k; }); q.done = k; Object.assign(e, { leg: k, task: -1, fought: true, here: room.id }); g.x = g.px = by.x; g.z = g.pz = by.z; let hero = { ...at };
  for (let i = 0; i < 60 * 20 && e.task < 0; i++) { if (Math.hypot(g.x - hero.x, g.z - hero.z) > 10) hero = w.freeSpot(g.x + 1, g.z, 0.5, g); a.hp = a.stats.maxHp; a.x = a.px = hero.x; a.z = a.pz = hero.z; w.step(1 / 60); w.drain(); } // der Held wartet in der Raummitte, wohin der Pfeil zeigt
  expect(e.task).toBeGreaterThanOrEqual(0);
});
it('jeder, den man geleitet, wird beim Namen genannt', () => { const all = Object.values(CHAPTERS).flatMap(questsOf).filter((q) => q.kind === 'escort'); expect(all.length).toBeGreaterThan(15); for (const q of all) expect(q.mark?.name ?? NAME[q.mark?.npc ?? 'woodcutter'], q.id).toBeTruthy(); });
