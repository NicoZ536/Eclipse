/** Rettung aus Nischen: Niemand bleibt hinter Requisiten hängen, in die ihn eine Fähigkeit gesetzt hat. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { usePace } from '../src/data/pace';
import { World } from '../src/sim/World';
import { isFree } from '../src/sim/movement';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { SITES } from '../src/sim/world/gen/sites';
import { markThing } from '../src/sim/world/quests';
import { QUEST_USE } from '../src/sim/world/quests/use';
import { openGround } from '../src/sim/world/rescue';
import { input, run, setupFor, spec } from './helpers';
import { act, playRun } from './world.bot';

beforeEach(() => usePace(true)); afterEach(() => usePace());
const quest = { id: 'cit_iron', kind: 'traces' as const, step: 'free' as const, stage: 0, level: 22, site: 'z_ketten' }, /** Nische hinter Käfigen und einer Kettensäule, von keiner Seite zu Fuß zu verlassen */ NOOK = { x: 93.458, z: 31.973 };
const world = () => { const w = new World({ ...spec('citadel', 1000), quest }), p = w.addPlayer(setupFor('guardian')); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); p.x = p.px = NOOK.x; p.z = p.pz = NOOK.z; const m = walkMask(w.map, 0.6); return { w, p, out: () => reached(flood(m, w.map.w, w.map.spawn.x, w.map.spawn.z), w.map.w, p.x, p.z, 0.3) }; };
describe('Nische auf z_ketten', () => {
  it.each([[-1, 0], [1, 0], [0, 1], [-0.7, 0.7], [0.7, 0.7]])('wer nach %d/%d drückt, steht nach wenigen Sekunden wieder auf breitem Grund', (mx, mz) => {
    const { w, p, out } = world(); expect(isFree(w, p.x, p.z, 0.4)).toBe(true); expect(out()).toBe(false); let t = 0; for (; t < 12 && !out(); t += 0.5) { input(w, p.id, { mx, mz, aimX: p.x + mx, aimZ: p.z + mz }); run(w, 0.5); } expect(out(), `${p.x}/${p.z}`).toBe(true); expect(t).toBeLessThan(10); expect(isFree(w, p.x, p.z, p.radius)).toBe(true);
  });
  it('wer nur steht, bleibt stehen', () => { const { w, p } = world(); run(w, 8); expect(Math.hypot(p.x - NOOK.x, p.z - NOOK.z)).toBeLessThan(0.3); });
  it('der Lauf, der dort hängen blieb, geht zu Ende', () => { const r = playRun({ region: 'citadel', seed: 1000, party: ['guardian', 'shade'], level: 23, maxMin: 25, quest }); expect(r.stuck).toBe(''); expect(r.phase).not.toBe('active'); }, 60000);
});
describe('Heimportal', () => {
  it('steht nie zugestellt: Am Marktplatz kommen nach dem Sieg beide heim', () => {
    const w = new World({ ...spec('valtheris', 23 * 7919), quest: { id: 'valtheris_market', kind: 'hold', step: 'free', stage: 0, level: 9, site: 'v_gassen' } }), ps = [w.addPlayer(setupFor('guardian')), w.addPlayer(setupFor('soulcaller'))]; run(w, 0.1); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); for (const n of [0, 1, 2]) QUEST_USE.hold!.use(w, markThing(w, n)!, ps[0]!);
    const k = markThing(w, 2)!; for (const p of ps) { const f = w.freeSpot(k.x + 1, k.z + 1.5, 0.5); p.x = p.px = f.x; p.z = p.pz = f.z; } w.mem.fights = []; w.mem.hold.won = true; for (const a of w.state.actors.filter((o) => o.team === 'foes')) w.removeActor(a.id); const skip = new Set<number>();
    for (let t = 0; t < 60 * 30 && w.state.run.phase === 'active'; t++) { for (const p of ps) act(w, p, true, false, false, skip); w.step(); for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0]!.id : 'close' }); } expect(w.state.run.phase).toBe('victory');
  });
  it('findet auf jedem Schauplatz am Ziel und am Ende breiten Grund, auch neben zugestellten Stellen', () => {
    for (const s of SITES.filter((o) => o.marks)) { const w = new World({ ...spec(s.region, 4242), quest: { id: 'probe', kind: 'traces', step: 'free', stage: 0, level: 5, site: s.id } }), mask = walkMask(w.map, 0.6), m0 = flood(mask, w.map.w, w.map.spawn.x, w.map.spawn.z); for (const r of w.map.rooms) if (r.tags.some((t) => t === 'end' || t.startsWith('mark:'))) { /* Inseln erreicht man mit dem Boot: ab ihrem eigenen Steg */ const l = w.map.sea?.landings.find((o) => r.tags.includes(`isle:${o.isle}`)), m = l ? flood(mask, w.map.w, l.x, l.z) : m0; for (const [dx, dz] of [[0, 0], [2.4, 1], [-3.4, 1.4]] as const) { const p = openGround(w, w.freeSpot(r.x + dx, r.z + dz, 1.4), 1.1); expect(reached(m, w.map.w, p.x, p.z, 0.36), `${s.id} ${r.tags}`).toBe(true); expect(isFree(w, p.x, p.z, 1.1), s.id).toBe(true); expect(Math.hypot(p.x - r.x, p.z - r.z), s.id).toBeLessThan(15); } } }
  }, 60000);
});
