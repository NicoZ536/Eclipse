/** Umzug einer Mission auf den Server mitten in Jagd, Aufträgen und Türen: Es geht weiter, wo man war. */
import { describe, expect, it } from 'vitest';
import type { Handover } from '../src/contracts/social';
import { CAPTAIN_IDS } from '../src/contracts/ids';
import { linkFlag } from '../src/data/hunts/captains';
import { JOBS } from '../src/data/hunts/jobs';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet, unrest } from '../src/sim/world/quiet';
import { setupFor, spec } from './helpers';
import { captain, finish, firstTrack, follow, hunt, nextTrack, put, readOne, roomsOf, rout } from './hunts.kit';

const begin = (region: string, board: object, seed = 3) => { const w = new World(spec(region as never, seed)), a = w.addPlayer({ ...setupFor('guardian'), board } as never); for (let k = 0; k < 200; k++) w.step(); return { w, a }; };
function move(w: World, id: number, forge?: (m: Record<string, any>) => void) {
  const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, id) })) as Handover; forge?.(raw.world.mem as Record<string, any>);
  const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(w.actor(id)!.setup!)); takeHandover(n, b, readHandover(raw)!, { repair: repairItem, known: new Set() }); for (let k = 0; k < 5; k++) n.step(); return { n, b };
}
const late = (w: World) => { w.state.run.time = w.state.time = 600; w.state.run.discovered = w.map.rooms.map((r) => r.id); };
const track = (w: World) => { const i = nextTrack(w); return [i.x, i.z, i.roomId, i.state]; };

describe('Jagd zieht mit um', () => {
  it.each(CAPTAIN_IDS)('%s: dieselben Orte, gelesene Spuren bleiben gelesen, und im Versteck wartet er mit seinen Wunden', (id) => {
    const { w, ps: [a] } = hunt(id); late(w); const none = move(w, a!.id).n; expect(track(none)).toEqual(track(w)); expect(none.state.run).toMatchObject({ hunt: { id, step: 'tracks', read: 0 } });
    readOne(w, a!, firstTrack(w)); const one = move(w, a!.id).n; expect(track(one)).toEqual(track(w)); expect(one.state.run).toMatchObject({ tracks: 1, hunt: { id, step: 'tracks', read: 1 }, quest: { done: 1 } }); expect(firstTrack(one).state).toBe(2);
    readOne(w, a!, nextTrack(w)); const two = move(w, a!.id).n; expect(track(two)).toEqual(track(w)); expect(two.state.run).toMatchObject({ tracks: 2, hunt: { id, read: 2 } });
    const c = rout(w, [a!]); expect(unrest(w), 'auf der Flucht kommt niemand dazu').not.toBeNull(); follow(w, [a!], c); if (w.mem.hunt.leg !== 'wait') return; /* schon gestellt */ const share = c.hp / c.stats.maxHp, r = roomsOf(w)[2]!, back = w.map.rooms.find((q) => q.id === w.mem.hunt.rest)!; put(w, [a!], back.x, back.z);
    const three = move(w, a!.id), den = captain(three.n)!; expect(three.n.state.run).toMatchObject({ hunt: { step: 'chase' }, quest: { done: 2 } }); expect(den.defId).toBe(id); expect(Math.hypot(den.x - r.x, den.z - r.z)).toBeLessThan(r.r); expect(den.hp / den.stats.maxHp).toBeCloseTo(Math.min(0.52, Math.max(0.3, share)), 1);
    three.b.stats.maxHp = three.b.hp = 1e7; finish(three.n, [three.b]); expect(three.n.state.run).toMatchObject({ hunted: true, hunt: { step: 'done' } });
  });
  it('erfundene Merker zählen nicht: Dann beginnt die Jagd neu oder bleibt im Rahmen', () => {
    for (const hunt_ of ['x', null, { kit: 'ja', level: 1e9 }, []]) { const { w, ps: [a] } = hunt('cap_banner'); late(w); const { n } = move(w, a!.id, (m) => { m.stages = { hunt: hunt_ }; }); expect(n.state.run.hunt).toMatchObject({ id: 'cap_banner', step: 'tracks', read: 0 }); expect(n.mem.huntLevel).toBeLessThan(60); }
  });
  it('beendet bleibt beendet, und eine freie Expedition bekommt keine erfundene Jagd', () => {
    const { w, ps } = hunt('cap_banner'), c = rout(w, ps); follow(w, ps, c); finish(w, ps); expect(quiet(w)).toBe(false);
    const none = begin('woods', {}); late(none.w); expect(move(none.w, none.a.id, (m) => { m.stages = { hunted: true, hunt: { trail: [1, 2], camp: 3, hide: 4, read: [0] } }; }).n.state.run.hunt).toBeUndefined();
  });
  it('die Stücke aus den Gliedern werden nach dem Umzug nicht noch einmal verteilt', () => { const { w, ps: [a] } = hunt('cap_banner', [{}], 26, CAPTAIN_IDS.map(linkFlag)); late(w); expect(a!.mem.huntKit).toBe(1); const had = w.state.run.boons[a!.id]?.length ?? 0, pots = a!.potions, { n, b } = move(w, a!.id); for (let k = 0; k < 240; k++) n.step(); expect(b.mem.huntKit).toBe(1); expect([n.state.run.boons[b.id]?.length ?? 0, b.potions]).toEqual([had, pots]); });
});
describe('Aufträge und Türen ziehen mit um', () => {
  it('jede Regel behält Stand und Ergebnis', () => {
    for (const rule of [...new Set(JOBS.map((j) => j.rule))]) { const d = JOBS.find((j) => j.rule === rule)!, { w, a } = begin(d.region ?? 'woods', { job: d.id }), j = w.state.run.jobs![0]!; late(w); j.have = Math.min(1, j.need - 1); const m = move(w, a.id).n.state.run.jobs![0]!; expect(m, rule).toMatchObject({ id: j.id, have: j.have, state: 'open' }); if (j.left !== undefined) expect(Math.abs(m.left! - j.left)).toBeLessThan(2); j.state = 'failed'; expect(move(w, a.id).n.state.run.jobs![0]!.state, rule).toBe('failed'); }
  });
  it('eine besuchte Tür bleibt offen, dahinter kommt niemand dazu', () => {
    let seed = 1, g = begin('woods', {}, seed); const door = (w: World) => w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit); while (!door(g.w) && seed < 40) g = begin('woods', {}, ++seed); const { w, a } = g, d = door(w)!; expect(d).toBeDefined(); late(w);
    expect(door(move(w, a.id).n)!.state).toBe(0); d.state = 2; w.state.run.doors = [d.data.door]; w.state.run.doorsClean = 1; w.state.run.tricked = 2; const { n } = move(w, a.id); expect(door(n)!.state).toBe(2); expect(n.state.run).toMatchObject({ doors: [d.data.door], doorsClean: 1, tricked: 2 }); expect(quiet(n)).toBe(true); n.mem.door = {}; expect(unrest(n)).toBe('locked');
  });
});
