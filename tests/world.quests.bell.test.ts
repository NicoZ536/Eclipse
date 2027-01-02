/** Der Glocke nach: Handglocke, Schlange, Lärm, große Glocken, Umzug, zu mehreren. Ganze Läufe auf allen Schauplätzen: tests/stages.underchapter.test.ts */
import { describe, expect, it } from 'vitest';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { chimes, ringChime } from '../src/sim/world/noise';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { markThing, questOf } from '../src/sim/world/quests';
import { beatAt, endBeat, startBeat } from '../src/sim/world/quests/beats';
import { QUEST_USE } from '../src/sim/world/quests/use';
import { quiet, unrest } from '../src/sim/world/quiet';
import { setupFor, spec } from './helpers';
import { playRun } from './world.bot';

const quest = (site = 'q_cellar_family', id = 'cellar_family') => ({ id, kind: 'bell' as const, step: 'free' as const, stage: 0, level: 31, site });
const start = (heroes = 1) => { const w = new World({ ...spec('undercity', 101), quest: quest() }), ps = Array.from({ length: heroes }, (_, i) => w.addPlayer(setupFor(CLASS_IDS[i]!))); w.step(); return { w, ps, p: ps[0]!, q: questOf(w), m: w.mem.bell, bell: w.state.interactables.find((i) => i.data.bell)!, lead: w.actor(w.mem.bell.id)! }; };
const calm = (w: World) => { w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.mem.fights = []; };
const put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; };
const use = (w: World, i: { id: number }, by: Actor) => { const t = w.state.interactables.find((o) => o.id === i.id)!; expect(QUEST_USE.bell!.canUse!(w, t, by), t.prompt).toBe(true); QUEST_USE.bell!.use(w, t, by); };
/** Was vorher am Ziel zu tun ist, ist geschafft */
const clear = (w: World, n: number) => { const b = beatAt(w, n)!; startBeat(w, b); calm(w); endBeat(w, b); calm(w); };
/** Geht mit der Taste in eine Richtung, so läutet sie wie im Spiel */
const run = (w: World, p: Actor, sec: number, how: { still?: boolean; guard?: boolean } = {}) => { const f = w.map.spawn.facing, inp = w.inputs.get(p.id)!; for (let i = 0; i < sec * 60; i++) { calm(w); inp.mx = how.still ? 0 : Math.sin(f); inp.mz = how.still ? 0 : Math.cos(f); w.step(); } inp.mx = inp.mz = 0; };
const line = (w: World) => w.state.interactables.filter((i) => i.data.freed);

describe('Der Glocke nach', () => {
  it('die Leute gehen erst los, wenn die Glocke klingt, und bleiben stehen, wenn sie schweigt', () => {
    const { w, p, m, bell, lead } = start(), from = { x: lead.x, z: lead.z }; expect(bell.prompt).toBe('Handglocke nehmen'); for (let i = 0; i < 90; i++) { calm(w); p.vx = 4; w.step(); } expect(m.rang).toBe(-99); expect(Math.hypot(lead.x - from.x, lead.z - from.z), 'ohne Glocke').toBeLessThan(0.6); use(w, bell, p); w.step(); expect(bell.data.holder).toBe(p.id); expect(bell.prompt, 'allein gibt es niemanden zum Übernehmen').toBe('');
    m.rang = -99; const r = m.rang; run(w, p, 1, { still: true }); expect(m.rang).toBe(r); run(w, p, 2.2); expect(m.rang).toBeGreaterThan(0); run(w, p, 1.5, { still: true }); const d = Math.hypot(lead.x - p.x, lead.z - p.z); expect(Math.hypot(lead.x - from.x, lead.z - from.z)).toBeGreaterThan(1.5); expect(d).toBeLessThan(4);
    const at = { x: lead.x, z: lead.z }; run(w, p, 1, { still: true }); expect(Math.hypot(lead.x - at.x, lead.z - at.z)).toBeLessThan(0.4);
  });
  it('die Gegner hören sie auch; eine große Glocke holt sie wieder weg', () => {
    const { w, p, m, bell } = start(); use(w, bell, p); const big = chimes(w).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]!, foe = w.spawnEnemy('cellar_dweller', p.x + 9, p.z); foe.mem.alert = false; m.beat = 0; p.vx = 4; const inp = w.inputs.get(p.id)!; inp.mx = 1; for (let i = 0; i < 30 && !foe.mem.hunch; i++) w.step(); expect(foe.mem.hunch).toBeTruthy(); ringChime(w, big, p); expect(foe.mem.lure).toBeTruthy();
  });
  it('am Ziel: erst der Ablauf, solange warten sie davor, dann nimmt man sie an die Hand, und die Schlange wird länger', () => {
    const { w, p, q, m, bell, lead } = start(), one = markThing(w, 0)!; const wait = w.state.interactables.filter((i) => i.data.caged); expect(wait).toHaveLength(6); for (const i of wait) { const k = markThing(w, i.data.g)!, d = Math.hypot(i.x - k.x, i.z - k.z); expect(d, 'steht nicht darin').toBeGreaterThan(1); expect(d).toBeLessThan(4); const front = (i.x - k.x) * Math.sin(k.rot) + (i.z - k.z) * Math.cos(k.rot); if (k.data.look === 'cellar_door') expect(front, 'wartet hinter der Tür, bis sie aufgeht').toBeLessThan(-0.8); else expect(front, 'steht sichtbar davor').toBeGreaterThan(0.8); } use(w, bell, p); expect(one.prompt).toBe(''); put(lead, w.freeSpot(one.x + 2.5, one.z, 0.5)); put(p, w.freeSpot(one.x + 3.5, one.z, 0.5)); startBeat(w, beatAt(w, 0)!); for (let i = 0; i < 40; i++) w.step(); expect(m.dock, 'noch nicht').toBe(-1); expect(w.state.run.objective).toMatch(/Wächter|Spuren/); endBeat(w, beatAt(w, 0)!); calm(w); w.step(); calm(w); w.step(); expect(m.dock).toBe(0); expect(one.prompt).toBe('An die Hand nehmen');
    use(w, one, p); expect(q.done).toBe(1); expect(m.dock).toBe(-1); expect(line(w)).toHaveLength(2); w.state.time += 1; run(w, p, 1); expect(line(w).every((i) => Math.hypot(i.x - lead.x, i.z - lead.z) < 9)).toBe(true);
  });
  it('im Überfall tasten sich Gegner, die nichts mehr hören, von selbst heran; ruhige Wachen bleiben ruhig', () => {
    const w = new World(spec('undercity', 101)), p = w.addPlayer(setupFor()); w.step(); calm(w); const r = w.map.rooms.find((o) => o.type === 'camp')!; put(p, w.freeSpot(r.x, r.z, 0.5)); const go = (kind: 'ambush' | 'guard') => { calm(w); const f = w.spawnEnemy('cellar_dweller', p.x + 7, p.z, { roomId: r.id }); w.mem.fights = [{ kind, waves: [[]], roomId: r.id, wave: 1, ids: [f.id], active: true, locked: false, t: 0, quiet: 0, done: false, waiting: [] }]; f.mem.alert = false; let seen = false; for (let i = 0; i < 60 * 9; i++) { w.step(); seen ||= !!f.mem.hunch; } return seen; };
    expect(go('guard')).toBe(false); expect(go('ambush')).toBe(true);
  });
  it('wer stürzt, lässt sich beliebig oft aufrichten: So geht der Auftrag nie verloren', () => {
    const { w, p, m, bell } = start(); use(w, bell, p); for (let k = 0; k < 5; k++) { const a = w.actor(m.id)!; w.damage(null, a, { amount: a.stats.maxHp * 9, flat: true, element: 'physical' }); for (let i = 0; i < 40; i++) { calm(w); w.step(); } const help = w.state.interactables.find((i) => i.data.help)!; expect(help, `${k}`).toBeTruthy(); expect(w.state.run.objective).toMatch(/gestürzt/); use(w, help, p); w.step(); expect(w.actor(m.id)!.hp).toBeGreaterThan(0); } expect(w.state.run.phase).toBe('active');
  });
  it('die Glocke lässt sich übergeben und fällt nicht mit ihrem Träger aus dem Spiel', () => {
    const { w, ps, m, bell } = start(2), [a, b] = ps as [Actor, Actor]; use(w, bell, a); w.state.time += 2; w.step(); expect(bell.prompt).toBe('Glocke übernehmen'); expect(QUEST_USE.bell!.canUse!(w, bell, a)).toBe(false); use(w, bell, b); w.step(); expect(m.by).toBe(b.id); w.playerLeft(b.id); for (let i = 0; i < 40; i++) { calm(w); w.step(); } expect(m.by).toBe(0); expect(bell.prompt).toBe('Handglocke nehmen'); expect(w.state.run.objective).toMatch(/Hebt die Handglocke/); use(w, bell, a); expect(m.by).toBe(a.id);
  });
  it('zieht samt Glocke und Schlange mit um', () => {
    const { w, p, q, m, bell } = start(); use(w, bell, p); w.state.run.discovered = w.map.rooms.map((r) => r.id); m.fought = 1; const one = markThing(w, 0)!; clear(w, 0); m.dock = 0; calm(w); w.step(); calm(w); use(w, w.state.interactables.find((i) => i.id === one.id)!, p); const room = w.map.rooms.find((r) => r.tags.includes('mark:0'))!; put(p, w.freeSpot(room.x, room.z, 0.6)); calm(w); w.step(); calm(w); expect(q.done).toBe(1); w.command(p.id, { cmd: 'dialog', dialogId: w.drain().flatMap((e) => (e.type === 'dialog' ? [e.dialog.id] : [])).at(-1)!, option: 'close' }); expect(unrest(w)).toBeNull();
    const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(p.setup!)); takeHandover(n, b, readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, p.id) })))!, { repair: repairItem, known: new Set() }); n.step(); expect(questOf(n).done).toBe(1); expect(n.mem.bell).toMatchObject({ by: b.id, started: true, fought: 1 }); expect(line(n)).toHaveLength(2); expect(Math.hypot(n.actor(n.mem.bell.id)!.x - b.x, n.actor(n.mem.bell.id)!.z - b.z)).toBeLessThan(5);
  });
  it('spielt sich in Gruppen, bei gleichem Start gleich, auch wenn der Träger geht', () => {
    const go = (party: ClassId[], leave = false) => { let gone = false; return playRun({ region: 'undercity', seed: 303, party, level: 30, boost: 1.4, maxMin: 25, quest: quest('q_cellar_walk', 'cellar_walk'), ...(leave ? { watch: (w: World) => { if (!gone && w.mem.bell.by && w.players.length > 1 && w.state.time > 40) { gone = true; w.playerLeft(w.mem.bell.by); } } } : {}) }); };
    for (const r of [go(['guardian', 'arcanist', 'soulcaller'], true), go([...CLASS_IDS])]) { expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(questOf(r.w).done).toBe(3); }
    const one = () => { const r = go(['shade', 'guardian']), a = r.w.players[0]!; return JSON.stringify([r.minutes, r.xp, a.x, a.z, r.w.state.tick]); }; expect(one()).toBe(one());
  }, 180_000);
  it('Umzug mitten im Lauf, danach zu Ende gespielt', () => {
    let moves = 0, last = -1; const r = playRun({ region: 'undercity', seed: 505, cls: 'guardian', level: 30, boost: 1.6, maxMin: 25, quest: quest('q_cellar_walk', 'cellar_walk'), move: (w) => { const q = questOf(w); if (!q.done || q.done === last || q.complete || !quiet(w)) return null; last = q.done; moves++; const a = w.players[0]!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); takeHandover(n, b, readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, a.id) })))!, { repair: repairItem, known: new Set() }); n.addCompanion(b.id, 'c_healer', b.level); return { w: n, heroes: [b] }; } });
    expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(moves).toBeGreaterThan(0);
  }, 180_000);
});
