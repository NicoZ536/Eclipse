/** Der fahrende Wagen und das Ende vorn, gemessen an docs/MISSIONEN.md auf dem Probe-Abschnitt: Tragen höchstens 25 m, niemand wartet, niemand läuft zurück, niemand klemmt fest. */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { repairItem } from '../src/meta/saving/repair';
import { navOf } from '../src/sim/ai/nav';
import { isFree } from '../src/sim/movement';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { fightIn } from '../src/sim/world/encounters';
import { endRoom, markRooms, markThing, questOf } from '../src/sim/world/quests';
import { beatAt } from '../src/sim/world/quests/beats';
import { along, laneOf, nearestOn } from '../src/sim/world/quests/lane';
import { QUEST_USE } from '../src/sim/world/quests/use';
import { usePace } from '../src/data/pace';
import { run, setupFor, spec } from './helpers';
import { PROBES, probeSpec } from './quests.probe';
import { playRun, playWon } from './world.bot';

usePace(true);
const put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; };
const begin = (region: (typeof PROBES)[number][0], seed = 101, heroes = 1) => { const w = new World({ ...spec(region, seed), quest: probeSpec('salvage', region) }), ps = Array.from({ length: heroes }, () => w.addPlayer(setupFor('guardian'))); for (const r of w.map.rooms) w.mem.spawned[r.id] = true; run(w, 0.3); return { w, ps, q: questOf(w), l: laneOf(w)!, m: w.mem.salvage }; };
/** Ein Takt ohne Gegner */ const tick = (w: World, n = 1) => { for (let i = 0; i < n; i++) { w.step(); w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.drain(); } };
/** Hebt Last `n` auf und trägt sie zum Wagen, mit dem Schritt eines Trägers. Liefert Weg und Zeit. */
function load(w: World, p: Actor, n: number) {
  const i = markThing(w, n)!, cart = w.mem.salvage.cart; put(p, w.freeSpot(i.x + 0.8, i.z, 0.5)); QUEST_USE.salvage!.use(w, i, p); let way = 0, t = 0;
  for (; !questOf(w).marks[n]!.done && t < 1200; t++) { const to = navOf(w).waypoint(p.x, p.z, cart.x, cart.z, p.radius) ?? cart, d = dist(p.x, p.z, to.x, to.z) || 1, k = Math.min(3.4 / 60, d); put(p, { x: p.x + ((to.x - p.x) / d) * k, z: p.z + ((to.z - p.z) / d) * k }); way += k; tick(w); } return { way, sec: t / 60 };
}

describe('Der Wagen', () => {
  it.each(PROBES)('%s: hält nah an jeder Last, fährt nur nach vorn und steht am Ende im letzten Raum', (region) => {
    for (const seed of [101, 202, 303]) {
      const { w, ps, q, l, m } = begin(region, seed), p = ps[0]!; let last = m.wagon.s;
      expect(l.stops).toEqual([...l.stops].sort((a, b) => a - b)); expect(l.stops).toHaveLength(5);
      for (let n = 0; n < 3; n++) {
        const i = markThing(w, n)!; put(p, w.freeSpot(i.x + 1.5, i.z + 1.5, 0.5)); for (let k = 0; k < 60 * 30; k++) { tick(w); expect(m.wagon.s, `${seed} Last ${n}`).toBeGreaterThanOrEqual(last - 1e-6); last = m.wagon.s; if (m.wagon.v === 0 && k > 60 * 3) break; }
        expect(dist(i.x, i.z, m.cart.x, m.cart.z), `${seed} Last ${n}`).toBeLessThanOrEqual(25); const c = load(w, p, n); expect(c.way).toBeLessThanOrEqual(25); expect(q.done).toBe(n + 1); expect(i.state).toBe(2);
      }
      const end = endRoom(w); put(p, w.freeSpot(end.x, end.z, 0.5)); for (let k = 0; k < 60 * 40 && !m.last; k++) tick(w); expect(m.last).toBe(true); expect(dist(m.cart.x, m.cart.z, end.x, end.z)).toBeLessThan(end.r); for (const i of [0, 1, 2].map((n) => markThing(w, n)!)) expect(dist(i.x, i.z, m.cart.x, m.cart.z)).toBeLessThan(1.2); // die Lasten sind mitgefahren
    }
  });
  it('steht der Weg entlang nirgends in Mauern oder Requisiten', () => { for (const [region] of PROBES) for (const seed of [101, 202, 303]) { const { w, l } = begin(region, seed); for (let s = 0; s <= l.length; s += 0.5) { const p = along(l, s); expect(isFree(w, p.x, p.z, 0.65), `${region} ${seed} bei ${s}`).toBe(true); } } });
  it('Wer vorausläuft, wartet nicht: Bis er an der nächsten Last ist und sie aufgehoben hat, ist der Wagen da', () => {
    for (const [region] of PROBES) {
      const { w, ps, l, m } = begin(region), p = ps[0]!; put(p, w.freeSpot(markThing(w, 0)!.x + 1, markThing(w, 0)!.z, 0.5)); tick(w, 60 * 20); load(w, p, 0); const from = m.wagon.s, to = nearestOn(l, markThing(w, 1)!); expect(to - from).toBeGreaterThan(20);
      for (let s = from; s < to; s += 5.6 / 60) { put(p, along(l, s)); tick(w); } const c = load(w, p, 1); expect(questOf(w).done, region).toBe(2); expect(c.sec, region).toBeLessThan(9);
    }
  });
  it('klemmt niemanden ein: Wer dagegenläuft, kommt hindurch, wer im Weg steht, rückt zur Seite', () => {
    const { w, ps, m, l } = begin('woods', 101, 2), [a, b] = ps as [Actor, Actor], c = m.cart; const side = { x: Math.cos(c.rot), z: -Math.sin(c.rot) };
    put(a, { x: c.x + side.x * 2.4, z: c.z + side.z * 2.4 }); put(b, w.freeSpot(c.x + 8, c.z + 8, 0.5)); if (!isFree(w, c.x - side.x * 2.4, c.z - side.z * 2.4, 0.5)) throw new Error('kein Platz für die Probe'); let sec = 0;
    m.wagon.rest = 1e9; for (; sec < 4 && (a.x - c.x) * side.x + (a.z - c.z) * side.z > -1.8; sec += 1 / 60) { w.inputs.set(a.id, { ...w.inputs.get(a.id)!, mx: -side.x, mz: -side.z }); tick(w); } expect(sec).toBeLessThan(2.5); w.inputs.set(a.id, { ...w.inputs.get(a.id)!, mx: 0, mz: 0 });
    m.wagon.rest = 0; const ahead = along(l, m.wagon.s + 6); put(a, ahead); put(b, { x: ahead.x + 0.3, z: ahead.z }); for (let k = 0; k < 60 * 12; k++) tick(w); for (const p of [a, b]) { expect(isFree(w, p.x, p.z, 0.3)).toBe(true); const s = Math.sin(c.rot), z = Math.cos(c.rot), t = Math.max(-0.6, Math.min(c.data.pole + 0.5, (p.x - c.x) * s + (p.z - c.z) * z)); expect(Math.hypot(p.x - c.x - s * t, p.z - c.z - z * t)).toBeGreaterThan(0.9); }
  });
  it('Trägt ein Gegner die Last fort, wandert der Halt mit, und der Weg zurück zum Wagen bleibt kurz', () => {
    const { w, ps, l, m } = begin('valtheris'), i = markThing(w, 0)!, far = along(l, l.stops[1]! + 45); tick(w, 60 * 15); put(ps[0]!, w.freeSpot(far.x, far.z, 0.5)); const at = w.freeSpot(far.x + 3, far.z + 1, 0.5); i.x = at.x; i.z = at.z; i.roomId = -1; tick(w, 60 * 15); expect(dist(m.cart.x, m.cart.z, i.x, i.z)).toBeLessThanOrEqual(25); expect(load(w, ps[0]!, 0).way).toBeLessThan(25);
  });
  it('zieht mit um: Der Wagen steht, wo er stand, auch auf dem letzten Stück, und Verladenes bleibt verladen', () => {
    const { w, ps, m } = begin('ashlands'), p = ps[0]!; for (const n of [0, 1, 2]) { put(p, w.freeSpot(markThing(w, n)!.x + 1, markThing(w, n)!.z, 0.5)); tick(w, 60 * 15); load(w, p, n); } tick(w, 60 * 3); w.state.run.discovered = w.map.rooms.map((r) => r.id); const s = m.wagon.s;
    const h = readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, p.id) })))!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(p.setup!)); takeHandover(n, b, h, { repair: repairItem, known: new Set() }); expect(questOf(n)).toMatchObject({ done: 3, complete: false }); run(n, 0.2);
    expect(Math.abs(n.mem.salvage.wagon.s - s)).toBeLessThan(3); expect(dist(n.mem.salvage.cart.x, n.mem.salvage.cart.z, m.cart.x, m.cart.z)).toBeLessThan(3); expect(n.mem.salvage.last).toBe(false);
  });
});
describe('Der Wagen und die Abläufe', () => {
  it.each([['clues,levers,falling', 'valtheris'], ['sleepers,runner,winch', 'woods'], ['nest,ally,duel', 'sanctum'], ['lure,bridge,runner', 'citadel']] as const)('%s: jede Last kommt auf den Wagen', (beats, region) => {
    const r = playWon({ region, seed: 101, cls: 'guardian', level: probeSpec('salvage', region).level + 3, maxMin: 20, quest: probeSpec('salvage', region, { beats: beats.split(',') }) }); expect(r.stuck).toBe(''); expect(r.w.state.run.quest!.done).toBe(3); expect(r.phase).toBe('victory');
  }, 60000);
});
describe('Der Dieb mit der Last', () => {
  const chase = () => {
    const w = new World({ ...spec('citadel', 101), quest: probeSpec('salvage', 'citadel', { beats: ['runner', 'runner', 'runner'] }) }), p = w.addPlayer(setupFor('guardian')); p.stats.maxHp = p.hp = 1e7; run(w, 0.2); const b = beatAt(w, 0)!;
    put(p, w.freeSpot(b.room.x, b.room.z, 0.5)); run(w, 2.5); const thief = w.actor(b.mem.id)!; expect(thief.dead).toBe(false); expect(fightIn(w, b.room.id)).toBeTruthy(); return { w, p, b, thief, load: markThing(w, 0)! };
  };
  const slay = (w: World, by: Actor, a: Actor) => w.damage(by, a, { amount: 1e9, flat: true, element: 'arcane' });
  it('Stirbt er weit weg, lässt sich die Last dort sofort aufheben, auch wenn sein Gefolge noch steht', () => {
    const { w, p, b, thief, load: i } = chase(), far = w.map.rooms.find((r) => r.id !== b.room.id && dist(r.x, r.z, b.room.x, b.room.z) > r.r + b.room.r + 8)!; put(thief, w.freeSpot(far.x, far.z, 0.6)); put(p, w.freeSpot(far.x + 2, far.z, 0.5)); run(w, 0.03); slay(w, p, thief); run(w, 0.08);
    expect(dist(i.x, i.z, far.x, far.z)).toBeLessThan(far.r); expect(fightIn(w, b.room.id)).toBeTruthy(); expect(i.data.wait).toBeFalsy(); expect(i.prompt).toBe(i.data.lift);
  });
  it('Stirbt er im Raum, weist der Pfeil zu seinem Gefolge, bis die Last frei ist', () => {
    const { w, p, b, thief, load: i } = chase(); put(thief, w.freeSpot(b.room.x + 2, b.room.z, 0.6)); run(w, 1 / 60); slay(w, p, thief); run(w, 0.58); expect(i.data.wait).toBe(true); const g = w.state.run.goal!; expect(w.state.run.objective).toBe('Besiegt sein Gefolge'); expect(w.state.actors.some((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, g.x, g.z) < 3)).toBe(true);
    for (let k = 0; k < 40 && fightIn(w, b.room.id); k++) { for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) slay(w, p, a); run(w, 0.5); } run(w, 0.08); expect(i.data.wait).toBeFalsy();
  });
});
describe('Das Ende liegt vorn', () => {
  it.each(['salvage', 'escort', 'free', 'hold'] as const)('%s: Das Portal geht im letzten Raum auf, und der Pfeil schickt niemanden zurück', (kind) => {
    let back = 0, most = 0, where = ''; const [region] = PROBES[kind === 'free' ? 3 : 0]!, r = playWon({ region, seed: 101, cls: 'arcanist', level: probeSpec(kind, region).level + 3 /* wie die übrigen Läufe hier: Geprüft wird der Ort des Portals, nicht die Härte */, maxMin: 20, quest: probeSpec(kind, region), watch: (w) => { const l = laneOf(w); if (!l) return; const q = questOf(w); most = l.stops[q.done] ?? 0; /* bis hierher ist alles erledigt */ const g = w.state.run.goal; if (g && w.state.tick % 10 === 0 && most - nearestOn(l, g) > back) { back = most - nearestOn(l, g); where = `${Math.round(w.state.time)} s, erledigt bis ${Math.round(most)} m: ${w.state.run.objective}`; } } }, () => { back = most = 0; where = ''; });
    expect(r.phase, r.stuck).toBe('victory'); const end = endRoom(r.w), gate = r.w.state.interactables.find((i) => i.kind === 'exit_portal')!; expect(dist(gate.x, gate.z, end.x, end.z)).toBeLessThan(end.r + 3); expect(back, where).toBeLessThan(28); expect(markRooms(r.w).every((o) => r.w.state.run.cleared.includes(o.id))).toBe(true);
  });
  it('Befreite bleiben bei den Helden, werfen mit Steinen und stehen am Ende am Ausgang', () => {
    let stones = 0; const r = playRun({ region: 'woods', seed: 101, cls: 'shade', level: 4, maxMin: 15, quest: probeSpec('free', 'woods'), watch: (w) => { stones += w.state.projectiles.filter((p) => p.look === 'boulder' && p.team === 'heroes').length ? 1 : 0; } }), end = endRoom(r.w), l = r.w.state.interactables.filter((i) => i.data.freed); expect(r.phase).toBe('victory'); expect(stones).toBeGreaterThan(20); expect(l).toHaveLength(3); for (const i of l) expect(dist(i.x, i.z, end.x, end.z)).toBeLessThan(end.r + 6);
  });
  it('Der Schützling holt auf, wenn die Helden vorauslaufen', () => {
    const w = new World({ ...spec('woods', 101), quest: probeSpec('escort', 'woods') }), p = w.addPlayer(setupFor('guardian')); for (const r of w.map.rooms) w.mem.spawned[r.id] = true; run(w, 0.5); const l = laneOf(w)!; for (let s = 0; s < l.stops[1]! - 4; s += 5.6 / 60) { put(p, along(l, s)); tick(w); } tick(w, 60 * 6); const a = w.actor(w.mem.escort.id)!; expect(dist(a.x, a.z, p.x, p.z)).toBeLessThan(14); expect(w.state.run.objective).not.toContain('wartet');
  });
});
