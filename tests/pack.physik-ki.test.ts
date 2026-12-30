/** Abschnitte physics, entities und behaviour: Form, Anwendung auf die laufende Welt und vollständige Rücknahme. */
import { afterEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { Actor, MapSpec } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import behaviour from '../src/pack/sim/behaviour';
import entities from '../src/pack/sim/entities';
import physics from '../src/pack/sim/physics';
import { shape as B } from '../src/pack/shape/behaviour';
import { newId, shape as E, type EntitiesData } from '../src/pack/shape/entities';
import { shape as P, type PhysicsData } from '../src/pack/shape/physics';
import { TEMPERS } from '../src/sim/ai/temper';
import { allBodies } from '../src/sim/colliders';
import * as registry from '../src/sim/registry';
import { kill } from '../src/sim/combat/damage';
import { RULES } from '../src/sim/rules';
import { World, zeroStats } from '../src/sim/World';
import { emptyMap } from './physik-ki.kit';

const spec: MapSpec = { regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: {} as never }, { Enemies, Regions } = registry;
const packs: Pack<SimHost>[] = [], pack = () => { const p = new Pack<SimHost>({ registry }, [behaviour, entities, physics] as unknown as Applier<object, SimHost>[], (e) => { throw e; }); packs.push(p); return p; };
afterEach(() => { for (const p of packs.splice(0)) { p.enter(null); p.set('entities', E.empty()); p.set('behaviour', B.empty()); p.set('physics', P.empty()); } });
const world = () => { const w = new World(spec, emptyMap()); w.addPlayer({ name: 'T', classId: 'guardian', level: 1, weapon: 'sword_shield', stats: { ...zeroStats(), maxHp: 1e6 }, abilities: ['', '', '', ''], ultimate: '', effects: [], potions: 0, special: null, look: { weapon: 'sword_shield', armorTier: 0, weaponTier: 0, tint: '#ffffff' } }); return w; };
const run = (w: World, n: number) => { for (let i = 0; i < n; i++) w.step(); };

describe('Form der Abschnitte', () => {
  it('nimmt Leeres an und zählt nur Abweichungen', () => { for (const s of [P, E, B]) { expect(s.count(s.check({}) as never)).toBe(0); expect(s.count(s.empty() as never)).toBe(0); } });
  it('hält Zahlen in ihren Grenzen und weist Unsinn ab', () => {
    expect(P.check({ world: { gravity: 99, friction: 0 }, bodies: { lost: { mass: -5 }, leer: {} } })).toEqual({ world: { gravity: 5, friction: 0.05 }, bodies: { lost: { mass: 0.05 } }, cloth: {}, props: {} });
    expect(() => P.check({ world: { gravity: 'viel' } })).toThrow(/Zahl/); expect(() => P.check({ props: { rock: { forms: [[[0, 0]]] } } })).toThrow(/Halbmesser/); expect(() => P.check(JSON.parse('{"bodies":{"__proto__":{"mass":2}}}'))).toThrow(/unzulässig/);
    expect(() => E.check({ kinds: { boese: { base: 'lost', name: 'X' } } })).toThrow(/Kennung/); expect(() => E.check({ kinds: { x_a: { name: 'X' } } })).toThrow(/abstammt/); expect(() => E.check({ tweaks: { lost: { coat: ['rot', 1] } } })).toThrow(/Farbe/);
    expect(B.check({ kinds: { lost: { aggression: 1000, off: ['lost_claw', 7, 'lost_claw'], passive: false, cooldowns: { lost_claw: -3 } } } })).toEqual({ kinds: { lost: { aggression: 20, off: ['lost_claw'], cooldowns: { lost_claw: 0 } } } });
  });
  it('bildet Kennungen aus deutschen Namen, auch mehrfach', () => { expect(newId('Glutwächter', () => false)).toBe('x_glutwaechter'); expect(newId('Größe & Süße', () => false)).toBe('x_groesse_suesse'); expect(newId('A', (i) => i === 'x_a' || i === 'x_a_2')).toBe('x_a_3'); expect(newId('!!!', () => false)).toBe('x_art'); });
});

describe('Arten', () => {
  it('leitet eine neue Art ab, setzt sie ins Gebiet und nimmt alles wieder zurück', () => {
    const p = pack(), w = world(), before = structuredClone(Regions.get('woods').enemies), usual = structuredClone(Enemies.get('lost')); p.enter(w);
    p.set('entities', E.check({ kinds: { x_neu: { base: 'lost', name: 'Neuer', hp: 1000, scale: 2, coat: ['#ff0000', 0.5], figure: 'drowned', resist: { fire: 0.5 }, regions: { woods: 3 } } } } satisfies Partial<EntitiesData>));
    const d = Enemies.get('x_neu'); expect(d).toMatchObject({ id: 'x_neu', name: 'Neuer', hp: 1000, kin: 'lost', figure: 'drowned', coat: ['#ff0000', 0.5] }); expect(d.resist).toEqual({ ...usual.resist, fire: 0.5 }); expect(Regions.get('woods').enemies.at(-1)).toEqual({ id: 'x_neu', w: 3 });
    const a = w.spawnEnemy('x_neu' as never, w.map.spawn.x + 3, w.map.spawn.z); run(w, 200); expect(a.name).toBe('Neuer'); expect(a.scale).toBe(2); expect(a.stats.maxHp).toBeGreaterThan(900);
    p.set('entities', E.empty()); expect(Enemies.find('x_neu')).toBeUndefined(); expect(Regions.get('woods').enemies).toEqual(before); expect(w.actor(a.id)).toBeUndefined(); expect(Enemies.get('lost')).toEqual(usual); expect(() => run(w, 30)).not.toThrow();
  });
  it('ändert vorhandene Arten samt stehenden Figuren und stellt sie genau wieder her', () => {
    const p = pack(), w = world(), usual = structuredClone(Enemies.get('mist_witch')); p.enter(w); const a = w.spawnEnemy('mist_witch', w.map.spawn.x + 4, w.map.spawn.z), hp = a.stats.maxHp; a.hp = hp / 2; const named = w.spawnEnemy('mist_witch', w.map.spawn.x + 6, w.map.spawn.z); named.name = 'Muhme Agathe';
    p.set('entities', E.check({ tweaks: { mist_witch: { hp: usual.hp * 3, name: 'Alte Hexe' } } })); expect(a.stats.maxHp / hp).toBeCloseTo(3, 1); expect(a.hp / a.stats.maxHp).toBeCloseTo(0.5, 5); expect(a.name).toBe('Alte Hexe'); expect(named.name).toBe('Muhme Agathe');
    p.set('entities', E.empty()); expect(Enemies.get('mist_witch')).toEqual(usual); expect(a.stats.maxHp / hp).toBeCloseTo(1, 1); expect(a.name).toBe(usual.name);
  });
  it('erbt vom Spiel, nicht von Änderungen am Vorbild, und meldet ein fehlendes Vorbild', () => {
    const p = pack(); p.set('entities', E.check({ kinds: { x_k: { base: 'lost', name: 'Kind' } }, tweaks: { lost: { hp: 5 } } })); expect(Enemies.get('x_k').hp).toBe(213); expect(Enemies.get('lost').hp).toBe(5); expect(() => p.set('entities', E.check({ kinds: { x_k: { base: 'gibtsnicht', name: 'Kind' } } }))).toThrow(/fehlt das Vorbild/); expect(Enemies.get('lost').hp).toBe(213);
  });
});

describe('Abgeleitete Bosse', () => {
  it('kämpfen und fallen wie ihr Vorbild, ohne dessen Kennung zu tragen', () => {
    const p = pack(), w = world(); p.enter(w); p.set('entities', E.check({ kinds: { x_hirsch: { base: 'hollow_stag', name: 'Junghirsch', hp: 500 }, x_rabe: { base: 'raven_hunter', name: 'Rabenbruder', hp: 500 } } }));
    for (const id of ['x_hirsch', 'x_rabe']) { const a = w.spawnEnemy(id as never, w.map.spawn.x + 5, w.map.spawn.z); let casts = 0; for (let i = 0; i < 900; i++) { w.step(); casts += w.drain().filter((e) => e.type === 'cast' && e.actorId === a.id).length; } expect(casts, id).toBeGreaterThan(0); kill(w, a, w.players[0]!); expect(() => run(w, 700)).not.toThrow(); expect(w.actor(a.id), id).toBeUndefined(); }
  });
});

describe('Verhalten', () => {
  const fight = (kinds: object, n = 900) => { const p = pack(), w = world(); p.enter(w); p.set('behaviour', B.check({ kinds })); const a = w.spawnEnemy('lost', w.map.spawn.x + 3, w.map.spawn.z), casts: string[] = []; a.stats.maxHp = a.hp = 1e6; for (let i = 0; i < n; i++) { w.step(); for (const e of w.drain()) if (e.type === 'cast' && e.actorId === a.id && e.phase === 'windup') casts.push(e.ability); } return { a, casts, w }; };
  it('Angriffslust, gesperrte und zusätzliche Fähigkeiten wirken', () => {
    const usual = fight({}).casts, eager = fight({ lost: { aggression: 6, cooldown: 0.2 } }).casts; expect(usual.length).toBeGreaterThan(2); expect(eager.length).toBeGreaterThan(usual.length * 1.3);
    const other = fight({ lost: { off: ['lost_claw', 'lost_lunge'], extra: [{ id: 'mw_bolt' }] } }).casts; expect(other.length).toBeGreaterThan(1); expect(new Set(other)).toEqual(new Set(['mw_bolt']));
  });
  it('Friedliche greifen erst an, wenn man sie verletzt', () => { const { a, casts, w } = fight({ lost: { passive: true } }); expect(casts).toEqual([]); expect(a.mem.alert).toBeFalsy(); w.damage(w.players[0]!, a, { amount: 5, element: 'physical' }); run(w, 60); expect(a.mem.alert).toBe(true); });
  it('leer = kein Eintrag, unbekannte Hirne fallen weg', () => { const p = pack(); p.set('behaviour', B.check({ kinds: { lost: { brain: 'gibtsnicht', sense: 3 } } })); expect(TEMPERS.kinds).toEqual({ lost: { sense: 3 } }); p.set('behaviour', B.empty()); expect(TEMPERS.kinds).toBeNull(); });
});

describe('Physik', () => {
  const put = (d: Partial<PhysicsData>) => { const p = pack(), w = world(); p.enter(w); p.set('physics', P.check(d)); return { p, w }; }, shoved = (w: World, a: Actor) => { const x = a.x; a.mem.brain = 'dummy'; w.push(a, Math.PI / 2, 2); run(w, 300); return a.x - x; };
  it('Reibung, Masse und Stoßkraft bestimmen den Weg eines Stoßes', () => {
    const far = (d: Partial<PhysicsData>) => { const { w } = put(d); return shoved(w, w.spawnEnemy('lost', w.map.spawn.x + 3, w.map.spawn.z + 5)); }, usual = far({}); expect(usual).toBeGreaterThan(1.8); expect(usual).toBeLessThan(2.2);
    expect(far({ world: { friction: 2 } }) / usual).toBeCloseTo(0.5, 1); expect(far({ world: { push: 0.5 } }) / usual).toBeCloseTo(0.5, 1); expect(far({ bodies: { lost: { mass: 12.15 } } }) / usual).toBeCloseTo(0.5, 1); expect(far({ world: { push: 0 } })).toBe(0);
  });
  it('Schwerkraft teilt die Sprunghöhe, angehaltene Physik bewegt nichts und lässt die Uhr laufen', () => {
    const top = (gravity: number) => { const { w } = put({ world: { gravity } }), a = w.spawnEnemy('lost', 20, 20); a.mem.brain = 'dummy'; run(w, 60); a.action = { id: 'x', phase: 'recover', t: 0, windup: 0, active: 0, recover: 1, aim: 0, aimX: 0, aimZ: 0, targetId: 0, hit: 0 }; a.mem.dash = { dir: 0, speed: 0, t: 0, dur: 0.5, h: 2, id: 'x' }; let y = 0; for (let i = 0; i < 30; i++) { w.step(); y = Math.max(y, a.y); } return y; }; expect(top(1)).toBeCloseTo(2, 1); expect(top(4)).toBeCloseTo(0.5, 1);
    const { w } = put({}), a = w.spawnEnemy('lost', 20, 20), t = w.state.time; a.mem.brain = 'dummy'; w.push(a, 0, 3); const { x, z, kz } = a; w.mem.stilled = true; run(w, 60); expect([a.x, a.z, a.kz]).toEqual([x, z, kz]); expect(w.state.time).toBeGreaterThan(t + 0.9); w.mem.stilled = false; run(w, 200); expect(a.z - z).toBeCloseTo(3, 0);
  });
  it('Halbmesser je Art gilt für stehende und neue Figuren und geht zurück', () => { const { p, w } = put({}), a = w.spawnEnemy('lost', w.map.spawn.x + 4, w.map.spawn.z), elite = w.spawnEnemy('lost', w.map.spawn.x + 7, w.map.spawn.z, { elite: ['swift'] }), r = elite.radius; p.set('physics', P.check({ bodies: { lost: { radius: 0.9 } } })); expect(a.radius).toBeCloseTo(0.9, 9); expect(elite.radius).toBeCloseTo(r * 2, 9); expect(w.spawnEnemy('lost', w.map.spawn.x - 4, w.map.spawn.z).radius).toBe(0.9); p.set('physics', P.empty()); expect(a.radius).toBeCloseTo(0.45, 9); expect(RULES).toMatchObject({ gravity: 1, friction: 1, grip: 1, push: 1, bodies: null, cloth: null, allCloth: null }); });
  it('Requisiten: ohne Körper geht man hindurch, mit eigener Form stößt man dort an', () => {
    const { p, w } = put({}), hero = w.players[0]!, x = hero.x, z = hero.z, walk = () => { hero.x = x; hero.z = z; run(w, 1); for (let i = 0; i < 120; i++) { w.inputs.set(hero.id, { seq: i, mx: 1, mz: 0, aimX: 0, aimZ: 0, buttons: 0, targetId: 0 }); w.step(); } return hero.x - x; }; w.map.props.push({ kind: 'rock', x: x + 2, z, rot: 0, scale: 1, variant: 0, collide: 0.6 }); p.set('physics', P.check({ props: { fern: { grow: 2 } } })); expect(allBodies(w.map)).toHaveLength(1); expect(walk()).toBeLessThan(1.3); p.set('physics', P.check({ props: { rock: { off: true } } })); expect(allBodies(w.map)).toHaveLength(0); expect(walk()).toBeGreaterThan(5);
    p.set('physics', P.check({ props: { rock: { forms: [[[0, 0, 0.55], [2, 0, 0.5]]], grow: 2 } } })); expect(allBodies(w.map).map((b) => [b.x - x, b.r])).toEqual([[2, 1.1], [4, 1]]); p.set('physics', P.empty()); expect(allBodies(w.map).map((b) => b.r)).toEqual([0.55]);
  });
  it('Regeln für Requisiten gelten auch in der Kopie, die der Kartenhelfer schickt', () => { const p = pack(); p.set('physics', P.check({ props: { rock: { off: true } } })); const m = emptyMap(); m.props.push({ kind: 'rock', x: 20, z: 20, rot: 0, scale: 1, variant: 0, collide: 0.6 }); p.map(m, spec); const w = new World(spec, structuredClone(m)); p.enter(w); expect(allBodies(w.map)).toHaveLength(0); });
  it('Regeln für Requisiten gelten auch in neu gebauten Karten', () => { const p = pack(); p.set('physics', P.check({ props: { rock: { off: true } } })); const m = emptyMap(); m.props.push({ kind: 'rock', x: 20, z: 20, rot: 0, scale: 1, variant: 0, collide: 0.6 }); p.map(m, spec); expect(allBodies(m)).toHaveLength(0); });
});
