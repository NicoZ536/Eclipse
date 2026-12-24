/** Umzug einer Mission auf den Server: Türen, Jagd, Aufträge und Hitze der nachgelieferten Etappen gehen mit. */
import { describe, expect, it } from 'vitest';
import type { Handover } from '../src/contracts/social';
import { CAPTAINS } from '../src/data/hunts/captains';
import { JOBS } from '../src/data/hunts/jobs';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { heatOf } from '../src/sim/world/beam';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { quiet, unrest } from '../src/sim/world/quiet';
import { setupFor, spec } from './helpers';

const hunted = Object.values(CAPTAINS).find((c) => c.region === 'woods')!, gather = JOBS.find((j) => j.rule === 'gather')!, swift = JOBS.find((j) => j.rule === 'swift')!;
const begin = (region: string, board: object, seed = 3) => { const w = new World(spec(region as never, seed)), a = w.addPlayer({ ...setupFor('guardian'), board } as never); for (let k = 0; k < 200; k++) w.step(); return { w, a }; };
function move(w: World, id: number, forge?: (m: any) => void) {
  const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, id) })) as Handover; forge?.((raw.world as any).mem);
  const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(w.actor(id)!.setup!)); takeHandover(n, b, readHandover(raw)!, { repair: repairItem, known: new Set() }); for (let k = 0; k < 5; k++) n.step(); return { n, b };
}

describe('Umzug der Etappen', () => {
  it('eine beendete Jagd bleibt beendet, eine begonnene fängt neu an', () => {
    const { w, a } = begin('woods', { hunt: hunted.id }); expect(w.state.run.hunt?.step).toBe('tracks'); w.state.run.time = w.state.time = 400; expect(move(w, a.id).n.state.run.hunt).toMatchObject({ step: 'tracks', read: 0 });
    Object.assign(w.state.run.hunt!, { step: 'done', read: 2 }); w.state.run.hunted = true; w.state.run.tracks = 2; const { n } = move(w, a.id); expect(n.state.run).toMatchObject({ hunted: true, tracks: 2, hunt: { step: 'done' } }); expect(n.state.interactables.some((i) => i.kind === 'hunt_track')).toBe(false);
  });
  it('ohne Wahl am Brett gibt es keine erfundene Jagd und keine erfundenen Türen', () => {
    const { w, a } = begin('woods', {}); w.state.run.time = w.state.time = 400; const { n } = move(w, a.id, (m) => { m.stages = { hunted: true, tracks: 9, doors: ['kiln', 'x', null], clean: 9, tricked: 9, jobs: [null, 7, { rule: 'gather', have: 99 }] }; }); expect(n.state.run.hunted).toBeUndefined(); expect(n.state.run.tracks).toBeUndefined(); expect(n.state.run.doors).toBeUndefined(); expect(n.state.run.jobs).toBeUndefined();
  });
  it('Aufträge behalten Stand und Frist', () => {
    const g = begin(gather.region ?? 'woods', { job: gather.id }), j = g.w.state.run.jobs![0]!, lying = g.w.state.interactables.filter((i) => i.kind === 'hunt_find').length; j.have = 2; const r = move(g.w, g.a.id).n; expect(r.state.run.jobs![0]).toMatchObject({ have: 2, state: 'open' }); expect(r.state.interactables.filter((i) => i.kind === 'hunt_find').length).toBe(lying - 2);
    const s = begin(swift.region ?? 'woods', { job: swift.id }); s.w.state.run.jobs![0]!.left = 33; expect(Math.round(move(s.w, s.a.id).n.state.run.jobs![0]!.left!)).toBe(33); s.w.state.run.jobs![0]!.state = 'failed'; expect(move(s.w, s.a.id).n.state.run.jobs![0]!.state).toBe('failed');
  });
  it('eine geöffnete Tür bleibt offen; dahinter und auf der Verfolgung kommt niemand dazu', () => {
    let seed = 1, w!: World, a!: ReturnType<typeof begin>['a']; for (; seed < 40; seed++) { ({ w, a } = begin('woods', {}, seed)); if (w.state.interactables.some((i) => i.kind === 'ice_door' && !i.data.exit)) break; }
    const door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; door.state = 2; w.state.run.discovered = w.map.rooms.map((r) => r.id); w.state.run.doors = [door.data.door]; w.state.run.doorsClean = 1; w.state.run.tricked = 3; const { n } = move(w, a.id), d = n.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!;
    expect(d.state).toBe(2); expect(n.state.run).toMatchObject({ doors: [door.data.door], doorsClean: 1, tricked: 3 }); expect(quiet(n)).toBe(true); n.mem.door = {}; expect(unrest(n)).toBe('locked'); n.mem.door = null; n.state.run.hunt = { id: hunted.id, step: 'chase', read: 2, goal: null }; expect(unrest(n)).toBe('boss');
  });
  it('Wüste: Hitze, Kühlung und Kurbeln', () => {
    const { w, a } = begin('lightsands', {}); a.mem.sun = 60; a.mem.heatRate = 0.6; w.state.run.cranks = 2; w.state.run.scorched = true; const { n, b } = move(w, a.id); expect(heatOf(b)).toBeGreaterThan(50); expect(b.mem.heatRate).toBe(0.6); expect(n.state.run).toMatchObject({ cranks: 2, scorched: true });
  });
  it('Nebelmeer: gewonnene Feuer brennen weiter, das Boot liegt am letzten Anleger; auf See kommt niemand dazu', () => {
    const { w, a } = begin('mistsea', {}), fires = w.state.interactables.filter((i) => i.kind === 'signal_fire'), rooms = fires.map((f) => f.roomId), level = w.mem.level; w.state.run.time = w.state.time = 900;
    w.state.run.discovered = w.map.rooms.filter((r) => r.type !== 'boss').map((r) => r.id); w.state.run.cleared = rooms.slice(0, 2); w.state.run.sea!.lit = [fires[0]!.data.isle, fires[1]!.data.isle]; for (const f of fires.slice(0, 2)) f.state = 2; const b = w.state.interactables.find((i) => i.kind === 'boat')!, n = w.map.sea!.landings.findIndex((l) => l.isle === fires[1]!.data.isle), l = w.map.sea!.landings[n]!; Object.assign(b, { x: l.bx, z: l.bz, data: { ...b.data, at: n, hull: 55 } }); const at = w.freeSpot(l.x, l.z, a.radius); a.x = a.px = at.x; a.z = a.pz = at.z;
    const { n: o, b: h } = move(w, a.id), c = o.state.interactables.find((i) => i.kind === 'boat')!; expect(o.state.run.sea!.lit).toEqual(w.state.run.sea!.lit); expect(o.mem.keysLeft).toBe(0); expect(o.mem.level).toBe(level + 2); expect(c.data).toMatchObject({ at: n, hull: 55 }); expect(Math.hypot(h.x - at.x, h.z - at.z)).toBeLessThan(2); const watch = o.map.rooms.find((r) => r.type === 'boss')!; expect(o.state.gates.filter((g) => g.roomId === watch.id).some((g) => g.closed)).toBe(false);
    const bad = move(w, a.id, (m) => { m.stages.sea = { lit: ['holm', 'reef', 'wrecks', 'watch'], at: 99, hull: -5, sunk: 1e9, salvage: 'x' }; }).n; expect(bad.state.run.sea!.lit).toHaveLength(2); expect(quiet(w)).toBe(true); w.status(a, 'aboard', 5); expect(unrest(w)).toBe('locked');
  });
});
