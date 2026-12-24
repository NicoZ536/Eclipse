/** Umzug einer Mission auf den Server mitten in Jagd, Aufträgen und Türen: Es geht weiter, wo man war. */
import { describe, expect, it } from 'vitest';
import type { Handover } from '../src/contracts/social';
import { CAPTAIN_IDS } from '../src/contracts/ids';
import { CAPTAINS } from '../src/data/hunts/captains';
import { JOBS } from '../src/data/hunts/jobs';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet, unrest } from '../src/sim/world/quiet';
import { setupFor, spec } from './helpers';

const begin = (region: string, board: object, seed = 3) => { const w = new World(spec(region as never, seed)), a = w.addPlayer({ ...setupFor('guardian'), board } as never); w.mem.huntTest = true; for (let k = 0; k < 200; k++) w.step(); return { w, a }; };
function move(w: World, id: number, forge?: (m: Record<string, any>) => void) {
  const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, id) })) as Handover; forge?.(raw.world.mem as Record<string, any>);
  const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(w.actor(id)!.setup!)); n.mem.huntTest = true; takeHandover(n, b, readHandover(raw)!, { repair: repairItem, known: new Set() }); for (let k = 0; k < 5; k++) n.step(); return { n, b };
}
const tracks = (w: World) => w.state.interactables.filter((i) => i.kind === 'hunt_track'), at = (w: World) => [tracks(w).map((i) => [i.roomId, i.state]), w.state.interactables.find((i) => i.kind === 'hunt_camp')?.roomId, w.mem.hunt?.hide];
const late = (w: World) => { w.state.run.time = w.state.time = 600; w.state.run.discovered = w.map.rooms.map((r) => r.id); };

describe('Jagd zieht mit um', () => {
  it.each(CAPTAIN_IDS)('%s: dieselben Orte, gelesene Spuren bleiben gelesen, das Lager steht noch', (id) => {
    const { w, a } = begin(CAPTAINS[id].region, { hunt: id }); expect(w.state.run.hunt?.step).toBe('tracks'); late(w); InteractableHandlers.get('hunt_track').use(w, tracks(w)[0]!, a); const one = move(w, a.id).n; expect(at(one)).toEqual(at(w)); expect(one.state.run).toMatchObject({ tracks: 1, hunt: { id, step: 'tracks', read: 1 } });
    InteractableHandlers.get('hunt_track').use(w, tracks(w)[1]!, a); const two = move(w, a.id).n; expect(at(two)).toEqual(at(w)); expect(two.state.run).toMatchObject({ tracks: 2, hunt: { id, step: 'camp', read: 2 } }); expect(two.state.run.hunt!.goal).toEqual(w.state.run.hunt!.goal);
  });
  it('auch wenn fast alle Räume schon geräumt sind, verschwindet die Jagd nicht', () => {
    const id = CAPTAIN_IDS.find((c) => CAPTAINS[c].region === 'woods')!, { w, a } = begin('woods', { hunt: id }); late(w); w.state.run.cleared = w.map.rooms.filter((r) => r.type !== 'boss' && r.id !== w.mem.hunt.camp && r.id !== w.mem.hunt.hide).map((r) => r.id); const { n, b } = move(w, a.id); expect(at(n)).toEqual(at(w));
    // und sie lässt sich drüben zu Ende bringen: Das Lager stellt sich, sobald jemand hineingeht
    const camp = n.map.rooms.find((r) => r.id === n.mem.hunt.camp)!; b.x = b.px = camp.x; b.z = b.pz = camp.z; for (let k = 0; k < 120; k++) n.step(); expect(n.state.actors.some((e) => e.defId === id && !e.dead)).toBe(true);
  });
  it('erfundene Orte zählen nicht: Dann beginnt die Jagd neu', () => {
    const id = CAPTAIN_IDS.find((c) => CAPTAINS[c].region === 'woods')!, { w, a } = begin('woods', { hunt: id }); late(w); const boss = w.map.rooms.find((r) => r.type === 'boss')!.id;
    for (const hunt of [{ trail: [0, 1], camp: boss, hide: 2, read: [0, 1] }, { trail: [0], camp: 1, hide: 1, read: [] }, 'x', null, { trail: [-1, 1e9], camp: {}, hide: NaN, read: [7] }]) { const { n } = move(w, a.id, (m) => { m.stages = { hunt }; }); expect(n.state.run.hunt).toMatchObject({ id, step: 'tracks', read: 0 }); expect(n.mem.hunt.camp).not.toBe(boss); }
  });
  it('beendet bleibt beendet, ohne Wahl am Brett gibt es keine', () => {
    const id = CAPTAIN_IDS.find((c) => CAPTAINS[c].region === 'woods')!, { w, a } = begin('woods', { hunt: id }); late(w); Object.assign(w.state.run.hunt!, { step: 'done', read: 2 }); w.state.run.hunted = true; expect(move(w, a.id).n.state.run).toMatchObject({ hunted: true, hunt: { step: 'done' } });
    const none = begin('woods', {}); late(none.w); expect(move(none.w, none.a.id, (m) => { m.stages = { hunted: true, hunt: { trail: [1, 2], camp: 3, hide: 4, read: [0] } }; }).n.state.run.hunt).toBeUndefined();
  });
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
