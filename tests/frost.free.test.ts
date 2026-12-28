/** Frostkrone, freie Aufträge und Wunsch: eigene Räume und Höhepunkte, dazu der Ablauf „Auftauen“. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { QuestSpec } from '../src/contracts/sim';
import { questText } from '../src/data/chapters';
import { InteractableHandlers } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { setBowl } from '../src/sim/world/cold';
import { KEEP } from '../src/sim/world/gen/regions/frostcrown_keep';
import { SLOPE } from '../src/sim/world/gen/regions/frostcrown_slope';
import { markRooms } from '../src/sim/world/quests';
import { beatAt, targetOf, thingsOf } from '../src/sim/world/quests/beats';
import { Moments } from '../src/sim/world/quests/moments';
import { setupFor, spec } from './helpers';

const IDS = ['frost_heralds', 'frost_shovels', 'frost_ice', 'frost_bells', 'frost_giant', 'frost_dark', 'frost_guestbook'];
const run = (w: World, s: number, each?: () => void) => { for (let i = 0; i < s * 60; i++) { each?.(); w.step(1 / 60); } };
const start = (id: string, o: Partial<QuestSpec> = {}, seed = 11) => {
  const t = questText(id)!, w = new World({ ...spec('frostcrown', seed), quest: { id, kind: t.kind, step: 'free', stage: 0, level: 26, site: `q_${id}`, ...(t.foe ? { foe: t.foe } : {}), ...o } }), p = w.addPlayer(setupFor('guardian')); run(w, 0.3); return { w, p };
};
const put = (w: World, a: { x: number; z: number; px: number; pz: number }, to: { x: number; z: number }) => { const s = w.freeSpot(to.x, to.z, 0.5); a.x = a.px = s.x; a.z = a.pz = s.z; };
const slay = (w: World) => { for (const e of w.state.actors) if (e.team === 'foes' && !e.dead) w.damage(null, e, { amount: 1e7, flat: true, element: 'physical' }); };

describe('Frostkrone: freie Aufträge', () => {
  it('jeder hat eigene Räume und einen Höhepunkt, und kein Raumname kommt zweimal vor', () => {
    const names: string[] = []; for (const id of IDS) { expect(questText(id)!.sites).toEqual([`q_${id}`]); expect({ ...SLOPE, ...KEEP }[id], id).toBeDefined(); expect(Moments.find(id), id).toBeDefined(); names.push(...start(id).w.map.rooms.map((r) => r.name)); }
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  }, 60000);
});
describe('Ablauf: Auftauen', () => {
  const frozen = () => { const g = start('frost_ice', { beats: ['thaw', 'guard', 'guard'] }), b = beatAt(g.w, 0)!; g.p.hp = g.p.stats.maxHp = 1e8; put(g.w, g.p, markRooms(g.w)[0]!); run(g.w, 1); return { ...g, b, bowls: g.w.state.interactables.filter((i) => i.kind === 'firebowl' && i.data.thaw === 0) }; };
  it('ohne Feuer taut nichts, mit allen Schalen wird das Ziel frei', () => {
    const { w, p, b, bowls } = frozen(); expect(b.phase).toBe('run'); expect(bowls.length).toBe(3); expect(thingsOf(w, b, 'ice').length).toBe(3); expect(targetOf(w, b)!.data.wait).toBe(true);
    run(w, 4, () => { slay(w); for (const i of bowls) setBowl(w, i, false); }); expect(b.step).toBe(0);
    const h = InteractableHandlers.get('firebowl'); for (const i of bowls) { expect(h.canUse!(w, i, p)).toBe(true); h.use(w, i, p); }
    run(w, 12, () => { slay(w); for (const i of bowls) setBowl(w, i, true); }); expect(b.phase).toBe('done'); expect(thingsOf(w, b, 'ice').length).toBe(0); expect(targetOf(w, b)!.data.wait).toBeUndefined();
  }, 30000);
  it('im Kampf bläst der Wind eine Schale aus, bei der niemand steht; der Stand zieht mit um', () => {
    const { w, b, bowls } = frozen(); for (const i of bowls) setBowl(w, i, true); let out = false; run(w, 15, () => { out ||= bowls.some((i) => i.state === 0); }); expect(out).toBe(true); expect(b.step).toBeGreaterThan(10); expect(b.step).toBeLessThanOrEqual(90);
  }, 30000);
});
