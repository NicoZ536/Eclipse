/** Reine Logik der Fenster Physik und KI: Vorhersagen im Bild, Zügel der KI, Mitschrift der Entscheidungen. Und: Zusehen verändert nichts. */
import { afterEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { Actor, MapSpec } from '../src/contracts/sim';
import { Leash } from '../src/editor/modules/ai/game/leash';
import { Minds } from '../src/editor/modules/ai/game/mind';
import { verdictText } from '../src/editor/modules/ai/words';
import { coast, contacts, flight, impulseFor } from '../src/editor/modules/physics/game/motion';
import { propTitle } from '../src/editor/modules/physics/props';
import { insight } from '../src/sim/ai/insight';
import { Enemies } from '../src/sim/registry';
import { World, zeroStats } from '../src/sim/World';
import { emptyMap } from './physik-ki.kit';

const spec: MapSpec = { regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: {} as never };
const world = () => { const w = new World(spec, emptyMap()); w.addPlayer({ name: 'T', classId: 'guardian', level: 1, weapon: 'sword_shield', stats: { ...zeroStats(), maxHp: 1e6 }, abilities: ['', '', '', ''], ultimate: '', effects: [], potions: 0, special: null, look: { weapon: 'sword_shield', armorTier: 0, weaponTier: 0, tint: '#ffffff' } }); return w; };
const mindsOf = (w: World) => new Minds(() => ({ t: w.state.time, tick: w.state.tick }), (id) => w.actor(id)?.name ?? '');
afterEach(() => { insight.ear = null; });

describe('Physik im Bild', () => {
  it('Ein gezogener Stoß endet dort, wohin gezogen wurde, und der Pfeil sagt es voraus', () => { const w = world(), a = w.spawnEnemy('lost', 20, 20); a.mem.brain = 'dummy'; const k = impulseFor(a, 3, -2); a.kx = k.x; a.kz = k.z; const e = coast(a, 1), { x, z } = a; expect([e.x, e.z].map((v) => +v.toFixed(6))).toEqual([3, -2]); for (let i = 0; i < 300; i++) w.step(); expect(a.x - x).toBeCloseTo(3, 1); expect(a.z - z).toBeCloseTo(-2, 1); });
  it('Die gezeigte Bahn eines Geschosses ist die geflogene, auch gelenkt und bis zur Wand', () => {
    for (const homing of [0, 3]) { const w = world(), t = w.spawnEnemy('training_dummy', 40, 34); t.radius = 0.3; const p = w.spawnProjectile({ look: 'x', element: 'fire', team: 'heroes', ownerId: w.players[0]!.id, x: 30, z: 20, dir: 0.4, speed: 14, life: 6, homing, targetId: t.id }), f = flight(w, p); let last = { x: p.x, z: p.z }; while (w.state.projectiles.length) { last = { x: p.x, z: p.z }; w.step(); } expect(Math.hypot(f.points.at(-2)! - p.x, f.points.at(-1)! - p.z), `gelenkt ${homing}, zuletzt ${last.x},${last.z}`).toBeLessThan(0.3); expect(f.end).toBe(homing ? 'hit' : 'wall'); }
  });
  it('Kontakte: Wand und Figur, jede Berührung einmal, Richtung von ihr weg', () => { const w = world(), a = w.spawnEnemy('lost', 20, 20), b = w.spawnEnemy('lost', 25, 20); a.x = 1.45; a.z = 20; b.x = 2.3; b.z = 20; const l = contacts(w, [a, b]); expect(l).toHaveLength(2); const wall = l.find((c) => !c.b)!; expect(wall.nx).toBeCloseTo(1); expect(wall.x).toBeCloseTo(1); expect(l.find((c) => c.b)).toMatchObject({ a: a.id, b: b.id }); });
  it('Namen der Requisiten sind deutsch', () => { expect(propTitle('rock_large')).toBe('Fels, groß'); expect(propTitle('tree_giant')).toBe('Baum, riesig'); expect(propTitle('zzz')).toBe('Zzz'); });
});

describe('Zügel der KI', () => {
  const setup = () => { const w = world(), l = new Leash(), a = w.spawnEnemy('lost', 35, 30), step = (n: number) => { for (let i = 0; i < n; i++) { l.before(w); w.step(); l.after(w); } }; a.stats.maxHp = a.hp = 1e6; return { w, l, a, step }; };
  it('Ohne Befehl bleibt jedes Hirn, wie es ist; danach kommt es zurück', () => { const { l, a, step } = setup(); a.mem.brain = 'prolog_still'; step(3); expect(a.mem.brain).toBe('prolog_still'); l.setMode(a.id, 'pause'); step(3); expect(a.mem.brain).toBe('editor_zuegel'); expect(l.brainOf(a)).toBe('prolog_still'); l.setMode(a.id, 'on'); step(1); expect(a.mem.brain).toBe('prolog_still'); delete a.mem.brain; l.setMode(null, 'off'); step(2); l.setMode(null, 'on'); step(1); expect('brain' in a.mem).toBe(false); });
  it('Angehalten steht sie, ein Einzelschritt lässt genau eine Entscheidung zu', () => { const { w, l, a, step } = setup(); step(120); let thought = 0; insight.ear = { ...mindsOf(w).ear, done: (x) => { if (x === a && (x.intent.mx || x.intent.mz || x.intent.cast || x.intent.face !== null)) thought++; } }; l.setMode(null, 'pause'); step(80); thought = 0; const { x, z } = a; step(60); expect(thought).toBe(0); expect(Math.hypot(a.x - x, a.z - z)).toBeLessThan(0.02); l.step(null, 1); step(30); expect(thought).toBeLessThanOrEqual(1); l.step(a.id, 5); step(30); expect(thought).toBeLessThanOrEqual(6); expect(l.modeOf(a.id)).toBe('pause'); });
  it('Aus vergisst sie ihr Ziel, Wegpunkte führen sie trotzdem', () => { const { l, a, step } = setup(); step(150); expect(a.mem.alert).toBe(true); l.setMode(a.id, 'off'); step(100); expect(a.mem.target).toBe(0); expect(a.mem.alert).toBe(false); l.walk(a.id, [{ x: 40, z: 40 }, { x: 45, z: 40 }], true); step(700); expect(l.get(a.id)!.way).toEqual([]); expect(Math.hypot(a.x - 45, a.z - 40)).toBeLessThan(1); });
  it('Ein festgelegtes Ziel gilt, obwohl ein anderes näher läge', () => { const { w, l, a, step } = setup(), far = w.addCompanion(w.players[0]!.id, 'c_guardian', 1); far.mem.brain = 'dummy'; far.stats.maxHp = far.hp = 1e6; far.x = far.px = 47; far.z = far.pz = 30; a.x = a.px = 32; step(60); expect(a.mem.target).toBe(w.players[0]!.id); l.target(a.id, far.id); step(20); expect(a.mem.target).toBe(far.id); l.release(a.id); step(60); expect(l.get(a.id)).toBeNull(); });
});

describe('Mitschrift der Entscheidungen', () => {
  it('nennt den gewählten Angriff, die verworfenen mit Zahlen und die Zielwahl', () => { const w = world(), m = mindsOf(w), a = w.spawnEnemy('colossus', 38, 30); a.stats.maxHp = a.hp = 1e6; insight.ear = m.ear; for (let i = 0; i < 900; i++) w.step(); const l = m.get(a.id)!.log, cast = l.find((e) => e.kind === 'cast')!; expect(Enemies.get('colossus').abilities).toContain(cast.what); expect(cast.weighed!.find((x) => x.id === cast.what)!.v).toBe('ok'); expect(l.some((e) => e.kind === 'target' && e.what === 'T' && e.rated!.length > 0)).toBe(true); expect(l.some((e) => e.kind === 'do' && e.what === 'approach' && e.until > e.t)).toBe(true); const refused = l.flatMap((e) => e.weighed ?? []).filter((x) => x.v === 'far' || x.v === 'cooldown' || x.v === 'rest'); expect(refused.length).toBeGreaterThan(0); for (const r of refused) expect(verdictText(r.v, r.have, r.need)).toMatch(/\d/); });
  it('Bosse nennen die Chancen ihrer Zufallswahl', () => { const w = world(), m = mindsOf(w), a = w.spawnEnemy('fallen_guardian', 34, 30); insight.ear = m.ear; for (let i = 0; i < 1500; i++) { a.hp = a.stats.maxHp; w.step(); } const pool = m.get(a.id)!.log.filter((e) => e.kind === 'cast' && e.weighed?.some((x) => x.share !== undefined)); expect(pool.length).toBeGreaterThan(0); for (const e of pool) expect(e.weighed!.reduce((s, x) => s + (x.share ?? 0), 0)).toBeCloseTo(1, 5); });
  it('Zusehen verändert nichts: mit und ohne Zuhörer derselbe Verlauf', () => {
    const play = (watch: boolean) => { const w = world(); w.addCompanion(w.players[0]!.id, 'c_arcanist', 5); ['lost', 'mist_witch', 'cursed_knight', 'shadow_hunter', 'ruin_archer'].forEach((d, i) => w.spawnEnemy(d as never, 36 + i, 26 + i * 2, { level: 3 })); w.spawnEnemy('hollow_stag', 24, 36); if (watch) insight.ear = mindsOf(w).ear; const out: unknown[] = []; for (let i = 0; i < 1500; i++) { w.step(); w.drain(); if (i % 50 === 0) out.push(w.state.actors.map((a: Actor) => [a.id, a.x, a.z, a.hp, a.facing, a.action?.id ?? ''])); } insight.ear = null; return JSON.stringify([out, w.rng]); }; expect(play(true)).toBe(play(false));
  });
});
