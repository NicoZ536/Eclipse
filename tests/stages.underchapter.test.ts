/** Kapitel Unterstadt: Belohnungen je Abschnitt, Stillhalten, Ansturm, Überraschung, Vorbeischleichen, Lager am Start und Schlussszene. Ablauf und Texte: tests/meta.chapter.under.test.ts, „Der Glocke nach“: tests/world.quests.bell.test.ts */
import { describe, expect, it } from 'vitest';
import './packs.all';
import './modelle.dateien';
import '../src/data/quests/moments';
import { CLASS_IDS, GROUND } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { doneFlag } from '../src/data/chapters';
import { holdStill } from '../src/data/quests/beats/hush';
import { figureModel } from '../src/render/figures';
import { World } from '../src/sim/World';
import { chimes, dinOf, hears, ringChime } from '../src/sim/world/noise';
import { fightsOf } from '../src/sim/world/encounters';
import { slipPast } from '../src/sim/world/stealth';
import { beatAt, startBeat, type Beat } from '../src/sim/world/quests/beats';
import { setupFor, spec } from './helpers';
import { MISSIONS, specOf } from './missions.rules';

describe('Belohnungen der Abschnitte', () => {
  const at = (region: 'undercity' | 'citadel', ...done: string[]) => { const w = new World(spec(region, 5)), p = w.addPlayer({ ...setupFor(), story: done.map((d) => doneFlag(`cellar_${d}`)) }); w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.map.ground.fill(GROUND.stone); return { w, p }; };
  const step = (...d: string[]) => { const { w, p } = at('undercity', ...d); p.vx = 4; return dinOf(w, p); }, roll = (...d: string[]) => { const { w, p } = at('undercity', ...d); p.action = { id: 'dodge', t: 0, phase: 'active' } as never; return dinOf(w, p); };
  it('Socken, Mantel, Klöppel, Trick und Brot wirken nur bei dem, der sie hat', () => {
    expect(step('knocks') / step()).toBeCloseTo(0.75, 2); expect(roll('walk') / roll()).toBeCloseTo(0.5, 2);
    const bell = (...d: string[]) => { const { w, p } = at('undercity', ...d), i = chimes(w)[0]!; ringChime(w, i, p); return i.data.t as number; }; expect(bell('bell') - bell()).toBe(3);
    const keeps = (...d: string[]) => { const { w, p } = at('undercity', ...d), f = w.spawnEnemy('cellar_dweller', p.x + 8, p.z); f.mem.ear = { [p.id]: w.state.time - 1.5 }; return hears(w, f, p); }; expect(keeps()).toBe(true); expect(keeps('crier')).toBe(false);
    const rest = (...d: string[]) => { const { w, p } = at('undercity', ...d); w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); p.hp = p.stats.maxHp * 0.5; const from = p.hp; for (let i = 0; i < 300; i++) { w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.step(); } return (p.hp - from) / p.stats.maxHp; }; expect(rest('oven') - rest()).toBeCloseTo(0.04, 1); expect(rest('oven')).toBeGreaterThan(rest() + 0.03);
  });
  it('anderswo ändern sie nichts', () => { const all = ['knocks', 'crier', 'bell', 'oven', 'walk'], { w, p } = at('citadel', ...all), q = at('citadel'); p.vx = q.p.vx = 4; expect(dinOf(w, p)).toBe(dinOf(q.w, q.p)); expect(p.mem.hush).toBeUndefined(); });
});


const put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; };
/** Held steht im Raum des Ablaufs, der gerade begonnen hat */
const beat = (id: string, kind: string) => {
  const w = new World(specOf(MISSIONS.find((m) => m.id === id)!, 101)), p = w.addPlayer(setupFor('guardian', { level: 32 })); w.step(); const b = [0, 1, 2].map((n) => beatAt(w, n)).find((o) => o?.id === kind) as Beat; expect(b, `${id} ${kind}`).toBeTruthy(); put(p, w.freeSpot(b.room.x, b.room.z, 0.6)); startBeat(w, b); w.step(); return { w, p, b };
};
const run = (w: World, sec: number, each: () => void = () => {}, until: () => boolean = () => false) => { for (let i = 0; i < sec * 60 && !until(); i++) { each(); w.step(); } };

describe('Stillhalten', () => {
  const quake = (move: boolean) => {
    const { w, p, b } = beat('cellar_knocks', 'hush'), hold = () => { p.hp = p.stats.maxHp; }; run(w, 20, hold, () => holdStill(b)); expect(holdStill(b)).toBe(true); expect(w.state.run.objective).toMatch(/Bleibt stehen/);
    for (const a of w.state.actors) if (a.team === 'foes') { a.stats.power = 0; a.statuses = []; a.stats.maxHp = a.hp = 1e6; } let own = 0; const from = new Map(w.state.actors.filter((a) => a.team === 'foes').map((a) => [a.id, a.hp])); w.drain();
    run(w, 5.5, () => { p.vx = 0; const inp = w.inputs.get(p.id)!; inp.buttons = 0; inp.mx = move ? Math.sin(w.state.time * 2) : 0; inp.mz = move ? Math.cos(w.state.time * 2) : 0; }, () => { for (const e of w.drain()) if (e.type === 'hit' && e.dstId === p.id && e.amount > p.stats.maxHp * 0.05) own++; return false; });
    return { own, foes: [...from].filter(([id, hp]) => (w.actor(id)?.hp ?? 0) < hp * 0.9).length };
  };
  it('wer stehen bleibt, den verschont die Decke, und sie fällt auf die Verlorenen', () => { const r = quake(false); expect(r.own).toBe(0); expect(r.foes).toBeGreaterThan(0); });
  it('wer weiterläuft, den trifft sie', () => { expect(quake(true).own).toBeGreaterThan(0); });
});
describe('Ansturm', () => {
  it('läutet eine Glocke, rennen die Leute hin und alle um, die dazwischenstehen; wer daneben steht, bleibt heil', () => {
    const { w, p, b } = beat('cellar_oven', 'rush'), door = w.state.interactables.find((i) => i.kind === 'beat' && i.data.role === 'door' && i.data.beat === b.n)!, bell = chimes(w).filter((i) => dist(i.x, i.z, b.room.x, b.room.z) < b.room.r + 1)[0]!; expect(door).toBeTruthy(); expect(bell).toBeTruthy();
    const foes = w.state.actors.filter((a) => a.team === 'foes' && !a.dead), mid = { x: (door.x + bell.x) / 2, z: (door.z + bell.z) / 2 }; expect(foes.length).toBeGreaterThan(0); const f = foes[0]!; for (const o of foes.slice(1)) w.removeActor(o.id); f.stats.maxHp = f.hp = 1e6; f.stats.power = 0; put(f, mid);
    const l = dist(door.x, door.z, bell.x, bell.z) || 1; put(p, w.freeSpot(mid.x + ((bell.z - door.z) / l) * 4, mid.z - ((bell.x - door.x) / l) * 4, 0.6)); p.hp = p.stats.maxHp; w.drain(); ringChime(w, bell, p); let own = 0; run(w, 2.2, () => put(f, mid), () => { for (const e of w.drain()) if (e.type === 'hit' && e.dstId === p.id) own += e.amount; return false; });
    expect(f.hp).toBeLessThan(f.stats.maxHp * 0.6); expect(own).toBe(0);
  });
});
describe('Schleichen lohnt sich', () => {
  const hall = () => { const w = new World(spec('undercity', 5)), p = w.addPlayer(setupFor('shade', { level: 32 })); w.step(); w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); return { w, p }; };
  it('der erste Treffer auf einen Ahnungslosen zählt doppelt, der zweite nicht mehr', () => {
    const { w, p } = hall(), f = w.spawnEnemy('cellar_dweller', p.x + 9, p.z); f.stats.maxHp = f.hp = 1e6; f.stats.armor = 0; f.mem.alert = false; const hit = () => { const a = f.hp; w.damage(p, f, { amount: 1000, flat: true, element: 'physical' }); return a - f.hp; }; for (let i = 0; i < 90; i++) w.step(); expect(f.mem.alert, 'hört nichts').toBeFalsy(); const one = hit(), two = hit(); expect(one / two).toBeGreaterThan(1.8); expect(one / two).toBeLessThan(2.3);
  });
  it('wer an einer Wache vorbeikommt, ohne dass sie ihn hört, bekommt Erfahrung und Leben; geweckte Wachen zahlen nichts', () => {
    const go = (caught: boolean) => {
      const { w, p } = hall(), r = w.map.rooms.filter((o) => o.type !== 'start' && o.type !== 'boss' && w.map.rooms.some((q) => q.depth > o.depth && o.links.includes(q.id)))[0]!, on = w.map.rooms.filter((q) => q.depth > r.depth).sort((a, b) => dist(b.x, b.z, r.x, r.z) - dist(a.x, a.z, r.x, r.z))[0]!, f = w.spawnEnemy('cellar_dweller', r.x, r.z, { roomId: r.id });
      w.mem.fights = [{ kind: 'guard', waves: [[]], roomId: r.id, wave: 1, ids: [f.id], active: true, locked: false, t: 0, quiet: 0, done: false, waiting: [] }]; expect(fightsOf(w)).toHaveLength(1); p.hp = p.stats.maxHp * 0.5; const xp = w.lootOf(p.id).xp, tick = () => { f.mem.alert = false; w.state.tick = Math.ceil(w.state.tick / 60) * 60; slipPast(w); }; put(p, w.freeSpot(r.x, r.z, 0.6)); if (caught) f.mem.caught = true; tick(); put(p, w.freeSpot(on.x, on.z, 0.6)); tick(); return { xp: w.lootOf(p.id).xp - xp, hp: p.hp / p.stats.maxHp };
    };
    const quiet = go(false); expect(quiet.xp).toBeGreaterThan(0); expect(quiet.hp).toBeGreaterThan(0.6); const loud = go(true); expect(loud.xp).toBe(0); expect(loud.hp).toBeCloseTo(0.5, 2);
  });
});
describe('Lager am Abstieg', () => {
  it('mit jedem Abschnitt kommt etwas dazu, nach Osric sind die Leute oben', () => {
    const steps = ['knocks', 'crier', 'bell', 'oven', 'walk'], see = (n: number, osric = false) => { const w = new World(specOf(MISSIONS.find((m) => m.id === 'cellar_files')!, 101)); w.addPlayer({ ...setupFor(), story: [...steps.slice(0, n).map((s) => doneFlag(`cellar_${s}`)), ...(osric ? ['boss_councilman'] : [])] }); for (let i = 0; i < 5; i++) w.step(); return [w.state.interactables.filter((i) => i.data.role === 'camp').length, w.state.interactables.filter((i) => i.kind === 'npc' && dist(i.x, i.z, w.map.spawn.x, w.map.spawn.z) < 12).length]; };
    for (let n = 0; n <= 5; n++) expect(see(n)[0], `${n}`).toBe(n); expect(see(5)[1]! - see(0)[1]!).toBe(4); expect(see(5, true)[1]).toBe(see(0)[1]);
  });
  it('Greta sitzt nicht im Lager, wo sie selbst mitspielt', () => { for (const id of ['cellar_walk', 'cellar_osric', 'cellar_files']) { const w = new World(specOf(MISSIONS.find((m) => m.id === id)!, 101)); w.addPlayer({ ...setupFor(), story: ['knocks', 'crier', 'bell', 'oven'].map((s) => doneFlag(`cellar_${s}`)) }); for (let i = 0; i < 5; i++) w.step(); expect(w.state.interactables.filter((i) => i.data.npc === 'greta'), id).toHaveLength(id === 'cellar_files' ? 1 : 0); } });
});
describe('Osrics Tür geht auf', () => {
  const people = (w: World) => w.state.interactables.filter((i) => i.kind === 'npc' && (i.data.npc === 'osric' || i.data.npc === 'greta'));
  it.each([1, 2, 4])('%i Helden: Osric und Greta stehen beim Gespräch da, frei von Truhe und Portal, und die Leute gehen vorbei', (n) => {
    for (const seed of [3, 8, 21]) {
      const w = new World(specOf(MISSIONS.find((m) => m.id === 'cellar_osric')!, seed)), hs = CLASS_IDS.slice(0, n).map((c) => w.addPlayer({ ...setupFor(c), story: ['knocks', 'crier', 'bell', 'oven', 'walk'].map((s) => doneFlag(`cellar_${s}`)) })), c = w.map.arena!, talk = new Set<number>(); let crowd = 0;
      hs.forEach((h, k) => { h.stats.maxHp = h.hp = 1e8; const p = w.freeSpot(c.x + Math.sin(k * 1.6 + seed) * (3 + k * 3), c.z + Math.cos(k * 1.6 + seed) * (3 + k * 3), h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; }); w.mem.keysLeft = 0;
      const step = (sec: number, until: () => boolean = () => false) => { for (let i = 0; i < sec * 60 && !until(); i++) { for (const h of hs) h.hp = h.stats.maxHp; w.step(); crowd = Math.max(crowd, w.state.interactables.filter((o) => o.kind === 'npc' && /_cellar$/.test(o.data.npc)).length); for (const e of w.drain()) if (e.type === 'dialog' && /Osric|Kellertür|Tür/.test(e.dialog.title)) talk.add(e.playerId); } };
      step(12, () => !!w.actor(w.state.run.bossId ?? 0)?.boss); const boss = w.actor(w.state.run.bossId ?? 0)!; expect(boss, `Startwert ${seed}`).toBeTruthy(); step(8); for (let i = 0; i < 60 && !boss.dead; i++) { boss.statuses = []; w.damage(hs[0]!, boss, { amount: 1e9, flat: true, element: 'physical' }); step(1, () => boss.dead); } expect(boss.dead).toBe(true);
      step(10, () => talk.size === n); expect(talk.size, `Startwert ${seed}`).toBe(n); step(1); const l = people(w); expect(l.map((i) => i.data.npc).sort()).toEqual(['greta', 'osric']); expect(crowd).toBeGreaterThan(2);
      const solid = w.state.interactables.filter((i) => i.kind === 'chest' || i.kind === 'exit_portal'); expect(solid.length).toBeGreaterThan(1); for (const i of l) { const at = `${seed} ${i.data.npc}`; expect(dist(i.x, i.z, hs[0]!.x, hs[0]!.z), at).toBeLessThan(5); for (const h of hs) expect(dist(i.x, i.z, h.x, h.z), at).toBeLessThan(9); for (const q of solid) expect(dist(i.x, i.z, q.x, q.z), `${at} ${q.kind}`).toBeGreaterThan(1.5); } expect(dist(l[0]!.x, l[0]!.z, l[1]!.x, l[1]!.z)).toBeGreaterThan(1.3);
    }
  }, 120_000);
  it('beide haben eine friedliche Gestalt', () => { for (const id of ['npc_greta', 'npc_osric']) expect(figureModel(id, null, 0.7).key).toBe(id); });
});
