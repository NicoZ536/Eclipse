/** Schlittenzug: Seil, Ofen, Sturm, Schneewehen, Umzug, zu mehreren. Ganze Läufe auf allen Schauplätzen: tests/stages.frostchapter.test.ts */
import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { CLASS_IDS } from '../src/contracts/ids';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { isWarm } from '../src/sim/world/cold';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { markThing, questOf } from '../src/sim/world/quests';
import { beatAt } from '../src/sim/world/quests/beats';
import { QUEST_USE } from '../src/sim/world/quests/use';
import { quiet, unrest } from '../src/sim/world/quiet';
import { setupFor, spec } from './helpers';
import { playRun } from './world.bot';

const quest = (site = 'f_tal', id = 'frost_soup') => ({ id, kind: 'sled' as const, step: 'free' as const, stage: 0, level: 26, site, ...(site.startsWith('q_') ? {} : { beats: ['guard', 'guard', 'guard'] }) /* die Regeln des Schlittens für sich; Abläufe im letzten Test */ });
const start = (heroes = 1, story: string[] = []) => { const w = new World({ ...spec('frostcrown', 101), quest: quest() }), ps = Array.from({ length: heroes }, (_, i) => w.addPlayer({ ...setupFor(CLASS_IDS[i]!), story })); w.step(); return { w, ps, p: ps[0]!, q: questOf(w), m: w.mem.sled, sled: w.state.interactables.find((i) => i.data.sled)! }; };
const calm = (w: World) => { w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); w.mem.fights = []; };
const put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; };
const use = (w: World, i: { id: number }, by: Actor) => { const t = w.state.interactables.find((o) => o.id === i.id)!; expect(QUEST_USE.sled!.canUse!(w, t, by), t.prompt).toBe(true); QUEST_USE.sled!.use(w, t, by); w.step(); };
const secs = (w: World, s: number) => { for (let i = 0; i < s * 60; i++) { calm(w); w.step(); } };

describe('Schlittenzug', () => {
  it('folgt am Seil dem Weg des Helden, bleibt eine Seillänge zurück und steht, sobald er zuschlägt', () => {
    const { w, p, sled, m } = start(), from = { x: sled.x, z: sled.z }; put(p, w.freeSpot(sled.x + 1, sled.z, 0.5)); w.step(); expect(sled.prompt).toBe('Seil nehmen'); use(w, sled, p); expect(m.by).toBe(p.id); expect(questOf(w).carrier).toBe(p.id); expect(w.has(p, 'slow')).toBe(true);
    const f = w.map.spawn.facing; for (let i = 0; i < 80; i++) { put(p, { x: p.x + Math.sin(f) * 0.07, z: p.z + Math.cos(f) * 0.07 }); w.step(); } expect(Math.hypot(sled.x - from.x, sled.z - from.z)).toBeGreaterThan(1.5); expect(Math.hypot(sled.x - p.x, sled.z - p.z)).toBeLessThan(2.6); expect(isWarm(w, p.x, p.z)).toBe(true);
    m.since = w.state.time - 1; p.action = { id: 'x', t: 0, phase: 'windup' } as never; w.step(); expect(m.by).toBe(0); expect(w.has(p, 'slow')).toBe(false); expect(sled.prompt).toBe('Seil nehmen');
  });
  it('allein ist er schwer; schiebt jemand mit, geht es ohne Bremse', () => {
    const { w, ps, sled } = start(2), [a, b] = ps as [Actor, Actor]; put(a, w.freeSpot(sled.x + 1, sled.z, 0.5)); put(b, { x: sled.x + 9, z: sled.z }); w.step(); use(w, sled, a); expect(w.has(a, 'slow')).toBe(true); put(b, { x: sled.x - 1, z: sled.z }); w.step(); expect(w.has(a, 'slow')).toBe(false);
  });
  it('der Ofen braucht Holz, geht sonst aus, wird kalt und lässt sich immer wieder anzünden', () => {
    const { w, p, sled, m } = start(); put(p, w.freeSpot(sled.x + 1, sled.z, 0.5)); m.wait = 1e6; secs(w, 3); expect(m.glow, 'erst wer aufbricht, verbraucht Glut').toBe(1); use(w, sled, p); m.glow = 0.4; w.step(); expect(sled.prompt).toBe('Holz nachlegen (2)'); use(w, sled, p); expect(m.wood).toBe(1); expect(m.glow).toBeCloseTo(0.9, 1);
    m.wood = 0; m.glow = 0.0001; w.step(); w.step(); expect(m.glow).toBe(0); expect(isWarm(w, sled.x, sled.z)).toBe(false); expect(m.by).toBe(0); expect(sled.prompt).toBe('Ofen anzünden'); secs(w, 1); expect(w.state.run.objective).toMatch(/Ofen/); use(w, sled, p); expect(m.glow).toBeGreaterThan(0.5); expect(isWarm(w, sled.x, sled.z)).toBe(true); expect(w.state.run.phase).toBe('active');
  });
  it('kündigt den Sturm an; wer dann abseits steht, friert schnell, am Ofen bleibt man warm', () => {
    const { w, ps, sled, m } = start(2), [a, b] = ps as [Actor, Actor], said: string[] = []; put(a, w.freeSpot(sled.x + 1, sled.z, 0.5)); use(w, sled, a); const far = w.map.rooms.find((r) => r.type === 'camp')!; m.wait = 4;
    for (let i = 0; i < 60 * 12; i++) { calm(w); put(a, { x: sled.x + 1, z: sled.z }); put(b, { x: far.x + 7, z: far.z }); for (const s of b.statuses) if (s.id === 'warm') s.t = 0; w.step(); for (const e of w.drain() as SimEvent[]) if (e.type === 'toast') said.push(e.text); }
    expect(said.some((t) => t.startsWith('Gleich kommt ein Schneesturm'))).toBe(true); expect(b.mem.cold).toBeGreaterThan(50); expect(a.mem.cold ?? 0).toBeLessThan(5);
  });
  it('an der Wehe: erst wenn der Schlitten da ist, lässt sie sich wegschaufeln; der Reihe nach, mit neuem Holz', () => {
    const { w, p, q, sled, m } = start(); const one = markThing(w, 0)!, two = markThing(w, 1)!; expect(one.prompt).toBe(''); m.wait = 1e6; put(p, w.freeSpot(sled.x + 1, sled.z, 0.5)); use(w, sled, p);
    sled.x = two.x; sled.z = two.z; put(p, sled); w.step(); expect(m.docked, 'nicht vor der ersten').toBe(false); m.trail = []; sled.x = one.x + 3; sled.z = one.z; put(p, sled); w.step(); expect(m.docked).toBe(true); expect(m.by).toBe(0); expect(w.state.actors.some((e) => e.team === 'foes') || w.mem.fights.length > 0).toBe(true); w.step(); expect(one.prompt).toBe('Schnee wegschaufeln');
    use(w, one, p); expect(q.done).toBe(1); expect(one.state).toBe(2); expect(m.wood).toBe(4); expect(m.docked).toBe(false); w.step(); expect(sled.prompt).toBe('Seil nehmen');
  });
  it('zieht samt Holz, Glut und Ort mit um; den letzten Angriff überspringt niemand', () => {
    const { w, p, q, sled, m } = start(); m.wait = 1e6; put(p, w.freeSpot(sled.x + 1, sled.z, 0.5)); use(w, sled, p); w.state.run.discovered = w.map.rooms.map((r) => r.id); m.wood = 3; m.glow = 0.6; m.fought = true; const r = w.map.rooms.find((o) => o.tags.includes('mark:0'))!, at = w.freeSpot(r.x, r.z, 1); m.by = 0; sled.x = at.x; sled.z = at.z; put(p, at); calm(w); w.step(); calm(w); expect(unrest(w)).toBeNull();
    const pack = (change: (h: ReturnType<typeof giveHandover>) => void = () => {}) => { const h = giveHandover(w, p.id); change(h); const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(p.setup!)); takeHandover(n, b, readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...h })))!, { repair: repairItem, known: new Set() }); return n; };
    const n = pack(), s = n.state.interactables.find((i) => i.data.sled)!; expect(n.mem.sled).toMatchObject({ wood: 3, fought: true, started: true }); expect(n.mem.sled.glow).toBeCloseTo(0.6, 1); expect(Math.hypot(s.x - sled.x, s.z - sled.z)).toBeLessThan(0.1); n.step(); expect(n.state.zones.filter((z) => z.look === 'sled_stove')).toHaveLength(1);
    expect(questOf(pack((h) => { h.run.quest!.done = [0, 1, 2]; }))).toMatchObject({ done: 2, complete: false }); m.last = true; expect(unrest(w)).toBe('boss'); expect(q.complete).toBe(false);
  });
  it('spielt sich in Gruppen, bei gleichem Start gleich, auch wenn der Ziehende geht', () => {
    const go = (party: ClassId[], leave = false) => { let gone = false; return playRun({ region: 'frostcrown', seed: 303, party, level: 28, boost: 1.4, maxMin: 25, quest: quest('f_pass'), ...(leave ? { watch: (w: World) => { if (!gone && w.mem.sled.by && w.players.length > 1 && w.state.time > 30) { gone = true; w.playerLeft(w.mem.sled.by); } } } : {}) }); };
    for (const r of [go(['guardian', 'arcanist', 'soulcaller'], true), go([...CLASS_IDS])]) { expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(questOf(r.w).done).toBe(3); }
    const one = () => { const r = go(['shade', 'guardian']), a = r.w.players[0]!; return JSON.stringify([r.minutes, r.xp, a.x, a.z, r.w.state.tick]); }; expect(one()).toBe(one());
  }, 180_000);
  it('Umzug mitten im Lauf, danach zu Ende gespielt', () => {
    let moves = 0, last = -1; const r = playRun({ region: 'frostcrown', seed: 505, cls: 'guardian', level: 28, boost: 1.6, maxMin: 25, quest: quest('f_pass'), move: (w) => { const q = questOf(w); if (!q.done || q.done === last || q.complete || !quiet(w)) return null; last = q.done; moves++; const a = w.players[0]!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); takeHandover(n, b, readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, a.id) })))!, { repair: repairItem, known: new Set() }); n.addCompanion(b.id, 'c_healer', b.level); return { w: n, heroes: [b] }; } });
    expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(moves).toBeGreaterThan(0);
  }, 180_000);
  it('beginnt der Ablauf im nächsten Raum mitten im Sturm, legt sich der Sturm, und es geht weiter', () => {
    const w = new World({ ...spec('frostcrown', 404), quest: quest('q_frost_soup') }); const p = w.addPlayer(setupFor('shade')), b = beatAt(w, 0)!; w.step();
    w.mem.sled.started = true; w.mem.sled.wait = -1; w.step(); expect(w.mem.sled.wait).toBeLessThan(0); put(p, b.room); for (let i = 0; i < 30 && b.phase === 'wait'; i++) w.step(); expect(b.phase).toBe('run'); w.step();
    expect(w.mem.sled.wait).toBeGreaterThan(0); for (let i = 0; i < 60; i++) w.step(); expect(w.state.run.objective).not.toMatch(/Schneesturm/);
  });
  it.each([['frost_soup', 1], ['frost_soup', 4], ['frost_sled', 2]] as const)('%s auf dem eigenen Abschnitt zu %i: Abläufe, dann ohne Sturm in den letzten Raum, dort endet es', (id, n) => {
    const legs = new Set<string>(), storms: number[] = []; let crew = 0; const r = playRun({ region: 'frostcrown', seed: 404, party: CLASS_IDS.slice(0, n), level: 28, boost: 1.6, maxMin: 25, quest: quest(`q_${id}`, id), watch: (w) => { const q = questOf(w); legs.add(w.state.run.objective.replace(/ [(·].*/, '')); if (w.mem.sled.wait <= 0) storms.push(q.done); crew = Math.max(crew, w.mem.moment?.crew?.length ?? 0); } });
    expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); const w = r.w, end = w.map.rooms.find((o) => o.tags.includes('end'))!, s = w.state.interactables.find((i) => i.data.sled)!, gate = w.state.interactables.find((i) => i.kind === 'exit_portal')!;
    expect(Math.hypot(s.x - end.x, s.z - end.z)).toBeLessThan(6); expect(Math.hypot(gate.x - end.x, gate.z - end.z)).toBeLessThan(end.r); expect(storms).not.toContain(3); expect([...legs].join('|')).toMatch(id === 'frost_soup' ? /Zieht den Topf hinauf zum Pass/ : /Zieht den Schlitten vor das Hoftor/); if (id === 'frost_soup') expect(crew).toBe(6);
  }, 240_000);
});
