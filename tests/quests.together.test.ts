/** Geleit, Feuer halten, Bergen und Dunkle Stunde gemeinsam: Umzug, Dazukommen mitten im Auftrag, Weggang dessen, der trägt. */
import { describe, expect, it } from 'vitest';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet, unrest } from '../src/sim/world/quiet';
import { markThing, questOf } from '../src/sim/world/quests';
import { QUEST_USE } from '../src/sim/world/quests/use';
import type { Actor } from '../src/contracts/sim';
import { run, setupFor } from './helpers';
import { NEW_KINDS } from './quests.kinds';
import { calm, play, start } from './quests.suite';

const deps = { repair: repairItem, known: new Set<string>() };
const pack = (w: World, change: (h: ReturnType<typeof giveHandover>) => void = () => {}) => { const h = giveHandover(w, w.players[0]!.id); change(h); return readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...h })))!; };
const swap = (w: World, h = pack(w)) => { const a = w.players[0]!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); b.setup!.effects = b.setup!.effects.filter((e) => !e.id.startsWith('w_')); n.updateSetup(b.id, b.setup!); takeHandover(n, b, h, deps); return { n, b }; };
const put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; }, ward = (w: World) => w.state.actors.find((a) => a.defId.startsWith('ward_') && !a.dead);
/** Der Wagen fährt mit: Es zählt, wo er gerade steht */ const cartOf = (w: World) => w.state.interactables.find((i) => i.data.goal)!;
const lift = (w: World, p: Actor, n = 0) => { const i = markThing(w, n)!; put(p, w.freeSpot(i.x + 0.9, i.z, 0.5)); QUEST_USE.salvage!.use(w, i, p); w.step(); calm(w); return i; };

describe('Umzug der neuen Auftragsarten', () => {
  it.each(NEW_KINDS)('%s: nach jedem Ziel umgezogen, zu Ende gespielt', (kind) => {
    let moves = 0, last = -1; const r = play(kind, 0, { cls: 'guardian', boost: 1.4, move: (w) => {
      const q = questOf(w); if (q.done === last || q.complete || (kind !== 'dark' && !q.done) || w.state.time < 20 || !quiet(w)) return null; last = q.done; moves++; const { n, b } = swap(w), v = questOf(n);
      expect([v.done, v.need, v.complete]).toEqual([q.done, q.need, false]); expect(v.marks.map((m) => m.done)).toEqual(q.marks.map((m) => m.done)); const exits = (x: World) => x.state.interactables.filter((i) => i.kind === 'exit_portal').length; expect(exits(n)).toBe(exits(w));
      n.addCompanion(b.id, 'c_healer', b.level); return { w: n, heroes: [b] };
    } }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(questOf(r.w).complete).toBe(true); expect(moves).toBeGreaterThanOrEqual(1);
  }, 60000);
  it('Geleit: Der Schützling kommt mit, samt Leben und Reserve', () => {
    const { w, ps, q } = start('escort'), a = ward(w)!, r = w.map.rooms.find((o) => o.tags.includes('mark:0'))!; calm(w); w.state.run.discovered = w.map.rooms.map((o) => o.id); put(ps[0]!, w.freeSpot(r.x, r.z, 0.5)); a.hp = a.stats.maxHp * 0.4; w.mem.escort.spare = 1; w.mem.escort.ambush = 1; const { n, b } = swap(w), c = ward(n)!;
    expect(Math.hypot(c.x - b.x, c.z - b.z)).toBeLessThan(4); expect(c.hp / c.stats.maxHp).toBeCloseTo(0.4, 1); expect([n.mem.escort.spare, n.mem.escort.ambush]).toEqual([1, 1]); run(n, 0.5); expect(n.state.actors.filter((o) => o.defId === 'ward_guest')).toHaveLength(1); expect(questOf(n).guard!.share).toBeGreaterThan(0.3); expect(q.guard).toBeTruthy();
  });
  it('Bergen: Eine getragene Last liegt danach zu Füßen, erfundene Orte zählen nicht', () => {
    const { w, ps } = start('salvage'), p = ps[0]!, home = { ...markThing(w, 0)! }; w.state.run.discovered = w.map.rooms.map((o) => o.id); lift(w, p); put(p, w.freeSpot(w.map.spawn.x, w.map.spawn.z, 0.5)); w.step(); expect(unrest(w)).toBeNull(); const { n, b } = swap(w), i = markThing(n, 0)!;
    expect(i.state).toBe(0); expect(Math.hypot(i.x - b.x, i.z - b.z)).toBeLessThan(1.5); expect(questOf(n).marks[0]).toMatchObject({ x: i.x, z: i.z }); run(n, 0.2); expect(i.prompt).not.toBe(''); QUEST_USE.salvage!.use(n, i, b); expect(i.state).toBe(1);
    for (const moved of [[{ n: 0, x: 1e9, z: 0 }], [{ n: 0, x: -5, z: -5 }], [{ n: 7, x: b.x, z: b.z }], 'x', [null]]) { const o = markThing(swap(w, pack(w, (h) => { h.run.quest!.moved = moved as never; })).n, 0)!; expect([o.x, o.z]).toEqual([home.x, home.z]); }
  });
  it('Bergen: Der Angriff auf den Karren lässt sich nicht überspringen', () => { const { w } = start('salvage'); w.state.run.discovered = w.map.rooms.map((o) => o.id); const { n } = swap(w, pack(w, (h) => { h.run.quest!.done = [0, 1, 2]; })); /* verladen bleibt verladen, sonst liefe man zurück; der Angriff im letzten Raum steht noch bevor */ expect(questOf(n)).toMatchObject({ done: 3, complete: false }); run(n, 1); expect(questOf(n).complete).toBe(false); expect(n.mem.salvage.last).toBe(false); w.mem.salvage.last = true; expect(unrest(w)).toBe('boss'); });
  it('Dunkle Stunde: Es wird nicht wieder hell', () => { const { w } = start('dark'); w.mem.dark.t = 200; w.step(); calm(w); const { n } = swap(w), q = questOf(n); expect(q.danger).toBe(questOf(w).danger); expect(q.danger).toBe(3); n.step(); expect(q.danger).toBe(3); });
});

describe('Dazukommen mitten im Auftrag', () => {
  it.each(NEW_KINDS)('%s: Einer kommt nach dem Beginn dazu und spielt bis zum Schluss mit', (kind) => {
    let late = 0; const r = play(kind, 0, { cls: 'guardian', move: (w) => { if (late || w.state.time < 12 || !quiet(w)) return null; const b = w.join(structuredClone(w.players[0]!.setup!), w.players[0]!.id, 1); late = b.id; return { w, heroes: [w.players[0]!, b] }; } });
    expect(late).toBeGreaterThan(0); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(r.w.actor(late)).toMatchObject({ kind: 'player', tint: 1 }); expect(r.w.lootOf(late).xp).toBeGreaterThan(0);
  }, 60000);
  it.each(['escort', 'hold'] as const)('%s: Der Schützling wächst mit der Gruppe und schrumpft mit ihr', (kind) => {
    const { w, ps } = start(kind); if (kind === 'hold') { const q = questOf(w); for (const n of [0, 1]) q.marks[n]!.done = true; q.done = 2; QUEST_USE.hold!.use(w, markThing(w, 2)!, ps[0]!); } const a = ward(w)!, full = a.stats.maxHp; a.hp = full / 2; const b = w.join(setupFor('guardian'), ps[0]!.id, 1); w.step();
    expect(a.stats.maxHp).toBeCloseTo(full * 1.3, -1); expect(a.hp / a.stats.maxHp).toBeCloseTo(0.5, 1); w.playerLeft(b.id); w.step(); expect(Math.abs(a.stats.maxHp - full)).toBeLessThanOrEqual(1); expect(a.hp / a.stats.maxHp).toBeCloseTo(0.5, 1);
  });
  it('Dunkle Stunde: Nach dem ersten Riss ist der Sieg sicher, dann kommt niemand mehr dazu', () => { const { w } = start('dark'); expect(quiet(w)).toBe(true); Object.assign(questOf(w), { done: 1, complete: true }); expect(quiet(w)).toBe(false); });
});

describe('Wer trägt, geht', () => {
  it.each(['geht', 'verliert die Verbindung', 'fällt'])('Träger %s: Die Last bleibt liegen, der andere hebt sie auf und lädt sie ab', (how) => {
    const { w, ps, q } = start('salvage', 0, 2), [a, b] = ps as [Actor, Actor], i = lift(w, a); expect([i.state, q.carrier]).toEqual([1, a.id]); put(a, w.freeSpot(w.map.spawn.x, w.map.spawn.z, 0.5)); w.step(); const at = { x: a.x, z: a.z };
    if (how === 'geht') w.playerLeft(a.id); else if (how === 'fällt') { a.hp = 0; a.downed = true; } else a.mem.absent = true; w.step(); calm(w); w.step(); expect([i.state, q.carrier]).toEqual([0, 0]); expect(Math.hypot(i.x - at.x, i.z - at.z)).toBeLessThan(2.5); expect(i.prompt).not.toBe('');
    put(b, w.freeSpot(i.x + 0.8, i.z, 0.5)); expect(QUEST_USE.salvage!.canUse!(w, i, b)).toBe(true); QUEST_USE.salvage!.use(w, i, b); w.step(); expect([i.state, q.carrier]).toEqual([1, b.id]); put(b, cartOf(w)); w.step(); expect(q.done).toBe(1); expect(i.state).toBe(2);
  });
  it('zwei tragen zugleich: Geht einer, behält der andere seine Last', () => { const { w, ps, q } = start('salvage', 0, 2), [a, b] = ps as [Actor, Actor], i = lift(w, a), k = lift(w, b, 1); w.playerLeft(a.id); w.step(); expect([i.state, k.state, q.carrier]).toEqual([0, 1, b.id]); });
});
