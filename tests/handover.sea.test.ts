/** Umzug einer Fahrt im Nebelmeer auf den Server: Boot, Gezeiten, Feuer und Mahlzeit gehen mit, Erfundenes nicht. */
import { bars } from '../src/sim/world/shared';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), SEA_READY: true }));
import type { Handover } from '../src/contracts/social';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { eventDef } from '../src/sim/world/events/registry';
import { isleOf } from '../src/sim/world/gen/sea';
import { dist } from '../src/core/math';
import { setupFor, spec } from './helpers';
import { sailTo } from './sea.bot';

const boatIn = (w: World) => w.state.interactables.find((i) => i.kind === 'boat')!, port = (w: World, isle: string) => w.map.sea!.landings.findIndex((l) => l.isle === isle), seat = (a: { statuses: { id: string; value?: number }[] }) => a.statuses.find((s) => s.id === 'aboard')?.value;
const start = (story: string[] = []) => { const w = new World(spec('mistsea', 4)), a = w.addPlayer({ ...setupFor('guardian'), story }), l = w.map.sea!.landings[0]!; a.x = a.px = l.x; a.z = a.pz = l.z; w.step(); w.status(a, 'invulnerable', 1e5); return { w, a }; };
const push = (w: World) => InteractableHandlers.get('boat')!.use(w, boatIn(w), w.players[0]!);
const pack = (w: World, change?: (h: any) => void) => { const h = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, w.players[0]!.id) })); change?.(h); return readHandover(h as Handover)!; };
const take = (w: World, h: Handover) => { const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(w.players[0]!.setup!)); takeHandover(n, b, h, { repair: repairItem, known: new Set() }); return { n, b }; };
/** Insel gewonnen: Räume besucht und geräumt */
const win = (w: World, isle: string, lit: boolean) => { for (const r of w.map.rooms) if (isleOf(r) === isle) { w.state.run.discovered.push(r.id); w.state.run.cleared.push(r.id); w.mem.spawned[r.id] = true; } const i = w.state.interactables.find((q) => q.kind === 'signal_fire' && q.data.isle === isle)!; i.state = 1; if (lit) InteractableHandlers.get('signal_fire')!.use(w, i, w.players[0]!); w.state.time = w.state.run.time = 200; w.state.run.sea!.turn = 230; return i; };

describe('Fahrt zieht um', () => {
  it('mitten auf See: gleicher Ort, gleicher Kurs, gleiche Gezeiten, und der Neue sitzt daneben', () => {
    const { w, a } = start(); push(w); sailTo(w, port(w, 'holm'), undefined, 6); const b = boatIn(w), sea = w.state.run.sea!; b.data = { ...b.data, hull: 71 }; sea.sunk = 1; const { n, b: me } = take(w, pack(w)), c = boatIn(n);
    expect(c.state).toBe(1); expect(dist(b.x, b.z, c.x, c.z)).toBeLessThan(0.01); expect(c.rot).toBeCloseTo(b.rot, 2); expect(c.data.hull).toBe(71); expect(n.state.run.sea).toEqual(sea); expect(seat(me)).toBe(seat(a)); expect(dist(me.x, me.z, c.x, c.z)).toBeLessThan(3);
    const mate = n.join(setupFor('shade'), me.id, 1); n.step(); expect(seat(mate)).toBe(1); expect(dist(mate.x, mate.z, c.x, c.z)).toBeLessThan(3); expect(c.data.crew).toBe(2); expect(sailTo(n, port(n, 'holm'))).toBeGreaterThan(0);
  });
  it('brennende Feuer brennen weiter, gewonnene lassen sich noch anzünden, und zwei öffnen Runas Wacht', () => {
    const { w } = start(); win(w, 'holm', true); win(w, 'reef', false); const { n } = take(w, pack(w)), fire = (isle: string) => n.state.interactables.find((q) => q.kind === 'signal_fire' && q.data.isle === isle)!; expect(n.state.run.sea!.lit).toEqual(['holm']); expect(fire('holm')).toMatchObject({ state: 2, prompt: '' }); expect(fire('reef')).toMatchObject({ state: 1, prompt: 'Signalfeuer anzünden' }); expect(fire('wrecks').state).toBe(0); expect(n.mem.level).toBe(w.mem.level);
    const boss = n.map.rooms.find((r) => r.type === 'boss')!, shut = () => n.state.gates.filter((g) => bars(g, boss.id) && g.look !== 'tide').some((g) => g.closed); expect(shut()).toBe(true); InteractableHandlers.get('signal_fire')!.use(n, fire('reef'), n.players[0]!); expect(n.mem.keysLeft).toBe(0); expect(shut()).toBe(false);
    const again = take(n, pack(n)).n; expect(again.mem.keysLeft).toBe(0); expect(again.state.gates.map((g) => g.closed)).toEqual(n.state.gates.map((g) => g.closed)); expect(again.state.run.sea!.lit).toEqual(['holm', 'reef']);
  });
  it('das Boot liegt am selben Anleger, auch bei Ebbe', () => {
    const { w } = start(); const n = port(w, 'reef'), l = w.map.sea!.landings[n]!, b = boatIn(w); Object.assign(b, { x: l.bx, z: l.bz, rot: l.rot }); b.data = { ...b.data, at: n }; w.mem.lastPort = n; w.state.run.sea = { ...w.state.run.sea!, flood: false, turn: w.state.time + 20 }; const { n: m } = take(w, pack(w)); expect(boatIn(m)).toMatchObject({ x: l.bx, z: l.bz, state: 0, data: { at: n } }); expect(m.mem.lastPort).toBe(n); expect(m.state.gates.filter((g) => g.look === 'tide').every((g) => !g.closed)).toBe(true);
  });
  it('Onnos Mahlzeit wirkt nach dem Umzug weiter, aber nicht doppelt', () => {
    const { w, a } = start(['boss_fleet_captain', 'meal_soup']), { n, b } = take(w, pack(w)); for (let k = 0; k < 5; k++) n.step(); expect(b.stats.maxHp).toBeCloseTo(a.stats.maxHp, 3); expect(b.mem.runFx).toEqual(a.mem.runFx);
  });
  it('das volle Netz wird weiter gezogen, der Junge wird noch einmal verteidigt', () => {
    let seen = 0; for (let seed = 1; seed < 40 && seen < 2; seed++) { const w = new World(spec('mistsea', seed)); for (const [id, m, want] of [['sea_net', { t: 9, wave: 2, foes: [] }, { t: 9, wave: 2 }], ['sea_child', { wave: 3, foes: [] }, { wave: 2 }]] as const) { const i = w.state.interactables.find((q) => q.data.event === id); if (!i) continue; if (!w.players.length) w.addPlayer(setupFor('guardian')); i.state = 1; (w.mem.events ??= {})[`${i.id}:0`] = { ...m }; const { n } = take(w, pack(w)), j = n.state.interactables.find((q) => q.id === i.id)!; expect(j).toMatchObject({ state: 1, prompt: '' }); expect(n.mem.events[`${j.id}:0`]).toMatchObject(want); eventDef(id)!.tick!(n, j, 0.1); expect(j.state).toBe(1); seen++; } } expect(seen).toBeGreaterThanOrEqual(2);
  });
});
describe('Erfundene Fahrt', () => {
  it('kein Feuer ohne gewonnene Insel, kein Weg zu Runa ohne zwei Feuer', () => {
    const { w } = start(), watch = w.map.rooms.filter((r) => isleOf(r) === 'watch').map((r) => r.id), at = port(w, 'watch'), { n, b } = take(w, pack(w, (h) => { h.world.mem.stages.sea.lit = ['holm', 'reef', 'wrecks']; h.run.discovered.push(...watch); h.world.mem.stages.sea.boat = { ...h.world.mem.stages.sea.boat, at }; h.world.mem.stages.sea.port = at; const l = w.map.sea!.landings[at]!; h.hero.x = l.x; h.hero.z = l.z; }));
    expect(n.state.run.sea!.lit).toEqual([]); expect(n.mem.keysLeft).toBe(2); expect(n.state.run.discovered.some((id) => watch.includes(id))).toBe(false); expect(boatIn(n).data.at).toBe(0); expect(isleOf(n.map.rooms.find((r) => r.id === n.room(b.x, b.z)) ?? { tags: [] })).not.toBe('watch');
  });
  it('ein Boot an Land liegt wieder am Steg, und Unsinn schadet nicht', () => {
    const { w } = start(), r = w.map.rooms.find((q) => isleOf(q) === 'holm')!; for (const sea of [{ boat: { x: r.x, z: r.z, rot: 0, hull: 50 } }, null, 7, [], { boat: null, lit: 'x', turn: Infinity, port: -3 }, { boat: { x: 1e9, z: NaN, hull: 1e9 }, turn: 1e5, sunk: -1 }]) { const { n } = take(w, pack(w, (h) => { h.world.mem.stages.sea = sea; })), b = boatIn(n); expect(b.state).toBe(0); expect(b.data.at).toBe(0); expect(b.data.hull).toBeLessThanOrEqual(100); expect(n.state.run.sea!.turn).toBeLessThanOrEqual(n.state.time + 50); for (let k = 0; k < 10; k++) n.step(); expect(Number.isFinite(b.x)).toBe(true); }
  });
});
