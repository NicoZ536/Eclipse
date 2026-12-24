import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { QuestSpec } from '../src/contracts/sim';
import { questText } from '../src/data/chapters';
import { World } from '../src/sim/World';
import { ASHLANDS } from '../src/sim/world/gen/sections/ashlands';
import { ashlands } from '../src/sim/world/gen/regions/ashlands';
import { beatAt, targetOf, thingsOf } from '../src/sim/world/quests/beats';
import { Moments } from '../src/sim/world/quests/moments';
import { markRooms } from '../src/sim/world/quests';
import { setupFor, spec } from './helpers';
import { InteractableHandlers } from '../src/sim/registry';

const IDS = ASHLANDS.map((s) => s.id.slice(2));
const start = (id: string, o: Partial<QuestSpec> = {}, seed = 11) => {
  const t = questText(id)!, w = new World({ ...spec('ashlands', seed), quest: { id, kind: t.kind, step: 'free', stage: 0, level: 18, site: `q_${id}`, ...(t.foe ? { foe: t.foe } : {}), ...o } }), p = w.addPlayer(setupFor('guardian')); run(w, 0.3); return { w, p };
};
const run = (w: World, s: number, each?: () => void) => { for (let i = 0; i < s * 60; i++) { each?.(); w.step(1 / 60); } };
const put = (w: World, a: { x: number; z: number; px: number; pz: number }, to: { x: number; z: number }) => { const s = w.freeSpot(to.x, to.z, 0.5); a.x = a.px = s.x; a.z = a.pz = s.z; };
const slay = (w: World) => { for (const e of w.state.actors) if (e.team === 'foes' && !e.dead) w.damage(null, e, { amount: 1e7, flat: true, element: 'physical' }); };

describe('Aschelande: eigene Abschnitte', () => {
  it('dreiundzwanzig Aufträge, jeder mit Gelände, Räumen und Höhepunkt', () => {
    expect(IDS.length).toBe(23); for (const s of ASHLANDS) {
      const own = ashlands.sections![s.id]!; expect(own, s.id).toBeDefined(); expect(Moments.find(s.id.slice(2)), s.id).toBeDefined(); expect(questText(s.id.slice(2))!.sites).toEqual([s.id]);
    }
  });
  it('kein Raumname kommt zweimal vor, und jeder Raum hat seinen eigenen Baustein', () => {
    const names: string[] = []; for (const id of IDS) for (const r of start(id).w.map.rooms) if (r.type !== 'boss') names.push(r.name); expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  }, 60000);
});
describe('Eigene Abläufe', () => {
  it('Erzlore: überrollt Gegner auf dem Gleis, und ohne sie geht es nicht weiter', () => {
    const { w, p } = start('ash_pay', { beats: ['ore_cart', 'guard', 'guard'] }), b = beatAt(w, 0)!, cart = thingsOf(w, b, 'cart')[0]!; p.hp = p.stats.maxHp = 1e7; /* es geht um die Lore, nicht um das Überleben */ expect(cart).toBeDefined(); put(w, p, markRooms(w)[0]!); run(w, 1); expect(b.phase).toBe('run');
    for (let k = 0; k < 6; k++) { slay(w); run(w, 2); } expect(b.phase).toBe('run'); expect(cart.state).toBe(0);
    const from = { x: cart.x, z: cart.z }, t = cart.data.track, foe = w.spawnEnemy('cursed_knight', (t.ax + t.bx) / 2, (t.az + t.bz) / 2, { level: 18, look: 'none', roomId: b.room.id }), h = InteractableHandlers.get('beat'); expect(h.canUse!(w, cart, p)).toBe(true); h.use(w, cart, p);
    const seen: number[] = []; run(w, 3, () => { seen.push(foe.hp / foe.stats.maxHp); foe.x = foe.px = (t.ax + t.bx) / 2; foe.z = foe.pz = (t.az + t.bz) / 2; }); expect(Math.min(...seen)).toBeLessThan(0.8); expect(Math.hypot(cart.x - from.x, cart.z - from.z)).toBeGreaterThan(8); slay(w); run(w, 2); expect(b.phase).toBe('done');
  }, 30000);
  it('Abschrecken: Drei Güsse machen das Ziel frei, und wer trödelt, dem glüht es wieder auf', () => {
    const { w, p } = start('ash_fires', { beats: ['quench', 'guard', 'guard'] }), b = beatAt(w, 0)!; put(w, p, markRooms(w)[0]!); run(w, 1); const l = thingsOf(w, b, 'water'), h = InteractableHandlers.get('beat'); expect(l.length).toBe(3); expect(targetOf(w, b)!.data.wait).toBe(true); p.hp = p.stats.maxHp = 1e7;
    h.use(w, l[0]!, p); expect(b.step).toBe(1); expect(h.canUse!(w, l[0]!, p)).toBe(false); run(w, 46, () => slay(w)); expect(b.step).toBe(0); expect(h.canUse!(w, l[0]!, p)).toBe(true);
    for (const i of l) h.use(w, i, p); expect(b.step).toBe(3); for (let k = 0; k < 6; k++) { slay(w); run(w, 1.5); } expect(b.phase).toBe('done'); expect(targetOf(w, b)!.data.wait).toBeUndefined();
  }, 30000);
});
