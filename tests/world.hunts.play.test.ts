/** Ganze Jagden mit Soldatentrupp auf echten Karten: jeder Hauptmann allein mit Begleiter, zu zweit und zu viert. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { CAPTAIN_IDS, type ClassId } from '../src/contracts/ids';
import { CAPTAINS } from '../src/data/hunts/captains';
import { Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { InteractableHandlers } from '../src/sim/registry';
import { GUARD_FLOOR } from '../src/data/stages';
import { drive, hero } from './ai.bot';

/** Wer hier steht, hat die Frostkrone hinter sich: so viel stärker als ein mittelmäßig ausgerüsteter Held, wie Wärter und Hauptleute mindestens aushalten */ const EARNED = (GUARD_FLOOR.hp + GUARD_FLOOR.power) / 2;
const PARTY: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], BUILD = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 };
function hunt(id: (typeof CAPTAIN_IDS)[number], n: number, seed: number) {
  const regionId = CAPTAINS[id].region, level = Math.max(14, Regions.get(regionId).level + 1), spec = { regionId, seed, difficulty: 'wanderer' as const, buildings: BUILD }, w = new World(spec, generateLevel(spec)); w.mem.huntTest = true;
  const ps = PARTY.slice(0, n).map((c) => { const p = hero(w, c, level, EARNED); p.setup!.board = { hunt: id }; return p; }); if (n === 1) w.addCompanion(ps[0]!.id, 'c_guardian', level); let t = 0, downs = 0; const step = () => { w.step(); for (const e of w.drain()) if (e.type === 'downed' && ps.some((p) => p.id === e.actorId)) downs++; };
  for (let i = 0; i < 180; i++) step(); const h = w.mem.hunt; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); for (const k of w.state.interactables.filter((q) => q.kind === 'hunt_track')) InteractableHandlers.get('hunt_track').use(w, k, ps[0]!);
  const times: number[] = []; for (const roomId of [h.camp, h.hide]) {
    const r = w.map.rooms.find((q) => q.id === roomId)!; w.heroes.forEach((p, k) => { const q = w.freeSpot(r.x + k - 1.5, r.z + 3, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; p.hp = p.stats.maxHp; }); const from = t, step0 = w.state.run.hunt!.step;
    while (t < 400 && w.state.run.phase === 'active' && !(w.state.run.hunt!.step !== step0 && !w.mem.fights.some((f: { roomId: number; done: boolean }) => f.roomId === roomId && !f.done))) { for (const p of ps) drive(w, p); step(); t += 1 / 60; } times.push(Math.round(t - from));
  }
  return { times, downs, step: w.state.run.hunt!.step, phase: w.state.run.phase };
}
describe('Ganze Jagd mit Trupp', () => {
  it.each(CAPTAIN_IDS)('%s: allein, zu zweit und zu viert gewonnen', (id) => { for (const n of [1, 2, 4]) { const r = hunt(id, n, 26 + n); process.stdout.write(`${id} ${n}: ${r.times.join('+')} s, Stürze ${r.downs}\n`); expect(r, `${id} zu ${n}`).toMatchObject({ step: 'done', phase: 'active' }); } }, 240_000);
});
