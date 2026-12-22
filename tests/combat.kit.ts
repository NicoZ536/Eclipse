/** Gemeinsame Werkzeuge der Kampftests. */
import type { Actor, EffectRef, SimEvent } from '../src/contracts/sim';
import type { ClassId, EnemyId, WeaponType } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import type { LevelMap } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { Abilities, Brains, Classes, Enemies } from '../src/sim/registry';
import { tryCast } from '../src/sim/combat/actions';
import { stagger } from '../src/sim/combat/damage';
import { input, run, setupFor, spec, world } from './helpers';
export { input, run, setupFor, world };

/** Erzeugte Karten je Startwert; das Erzeugen kostet mehr als mancher Test. */
const maps = new Map<number, LevelMap>();
/** Leere Welt mit einem Spieler in der Mitte des ersten Raums, volle Energie. */
export function arena(cls: ClassId, o: { effects?: EffectRef[]; weapon?: WeaponType; seed?: number; level?: number } = {}) {
  const base = setupFor(cls);
  const seed = o.seed ?? 7,
    w = new World(spec(undefined, seed), maps.get(seed));
  maps.set(seed, w.map);
  w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true]));
  const p = w.addPlayer(setupFor(cls, { effects: o.effects ?? [], weapon: o.weapon ?? base.weapon, level: o.level ?? 1 }));
  // Ebene freie Fläche: Kampftests hängen nicht am Kartengenerator.
  const m = (w.map = {
    ...w.map,
    props: [],
    solid: w.map.solid.slice(),
    fill: w.map.fill.slice(),
    rooms: [{ ...w.map.rooms[0]!, x: p.x, z: p.z }, ...w.map.rooms.slice(1)],
  });
  w.state.gates = [];
  w.state.interactables = [];
  for (let z = Math.max(1, Math.floor(p.z - 24)); z < Math.min(m.h - 1, p.z + 24); z++)
    for (let x = Math.max(1, Math.floor(p.x - 24)); x < Math.min(m.w - 1, p.x + 24); x++) {
      m.solid[z * m.w + x] = 0;
      m.fill[z * m.w + x] = 0;
    }
  p.facing = Math.PI / 2;
  w.step();
  w.drain();
  return { w, p };
}
const still = Enemies.get('lost');
if (!Enemies.find('test_foe')) {
  Brains.add('test_still', () => {});
  Enemies.add('test_foe', { ...still, brain: 'test_still', resist: undefined });
}
/** Regloser Gegner mit viel Leben, `dx`/`dz` relativ zum Spieler, Blick zum Spieler. */
export function foe(w: World, p: Actor, dx = 2, dz = 0, hp = 1e5): Actor {
  const e = w.spawnEnemy('test_foe' as EnemyId, p.x + dx, p.z + dz);
  Object.assign(e, { x: p.x + dx, z: p.z + dz, px: p.x + dx, pz: p.z + dz, facing: Math.atan2(-dx, -dz) });
  e.stats.moveSpeed = 0;
  e.stats.maxHp = e.hp = hp;
  e.stats.armor = 0;
  e.maxPoise = e.poise = 1e6;
  e.mem.next = 1e9;
  e.mem.alert = true;
  w.grid.rebuild(w.state.actors);
  return e;
}
/** Zweiter Held (Spieler) neben dem ersten. */
export function buddy(w: World, cls: ClassId = 'arcanist', dx = -1.5): Actor {
  const b = w.addPlayer(setupFor(cls)),
    p = w.players[0]!;
  b.x = b.px = p.x + dx;
  b.z = b.pz = p.z;
  w.grid.rebuild(w.state.actors);
  return b;
}
/** Wirkt eine Fähigkeit sofort (Kosten und Abklingzeit aufgehoben) und simuliert `sec`. */
export function cast(w: World, p: Actor, id: string, target: Actor | { x: number; z: number; id?: number }, sec = 1.5): SimEvent[] {
  p.action = null;
  p.energy = p.stats.maxEnergy;
  p.stamina = p.stats.maxStamina;
  p.ult = 100;
  delete p.cooldowns[id];
  if (!tryCast(w, p, id, target.x, target.z, target.id ?? 0)) throw new Error(`${id} ließ sich nicht wirken`);
  const ev = w.drain();
  ev.push(...run(w, sec));
  return ev;
}
export const dealt = (e: Actor) => e.stats.maxHp - e.hp;
export const has = (e: Actor, id: string) => e.statuses.some((s) => s.id === id);

/**
 * Drehbuch, das alle Fähigkeiten, Waffenketten, Ausweichen, Parieren, Treffer, Kills und beide Ultimates einer Klasse durchspielt.
 * Liefert einen Fingerabdruck; unterscheidet er sich mit/ohne Effekt nicht, ist der Effekt wirkungslos.
 */
export function script(cls: ClassId, effects: EffectRef[], o: { weapon?: WeaponType; seed?: number } = {}): string {
  const key = JSON.stringify([cls, effects, o]),
    known = played.get(key) ?? play(cls, effects, o);
  played.set(key, known);
  return known;
}
/** Die Simulation ist deterministisch: gleiche Vorgaben müssen nur einmal laufen. */
const played = new Map<string, string>();
function play(cls: ClassId, effects: EffectRef[], o: { weapon?: WeaponType; seed?: number }): string {
  const { w, p } = arena(cls, { effects, weapon: o.weapon, seed: o.seed }),
    b = buddy(w, 'soulcaller'),
    def = Classes.get(cls),
    log: string[] = [];
  const weapon = def.weapons.find((x) => x.type === (o.weapon ?? def.weapons[0]!.type))!;
  const note = () =>
    log.push(
      [
        p.hp,
        p.shield,
        p.energy,
        p.stamina,
        p.ult,
        b.hp,
        b.shield,
        b.energy,
        w.state.actors.length,
        w.state.zones.length,
        ...w.state.actors.filter((a) => a.team === 'foes').flatMap((a) => [a.hp, ...a.statuses.flatMap((s) => [s.stacks, s.dur])]),
      ]
        .map((v) => Math.round(v * 100) / 100)
        .join(','),
    );
  const pack = () => [foe(w, p, 2), foe(w, p, 3, 1.4), foe(w, p, 2.6, -1.8), foe(w, p, 1.8, 2.6, 60)];
  const all = [...def.abilities.map((x) => x.id), ...def.ultimates.map((x) => x.id)];
  let foes = pack();
  const chain = () => {
    let id: string | undefined = weapon.light;
    const seen = new Set<string>();
    while (id && !seen.has(id)) {
      seen.add(id);
      cast(w, p, id, foes[0]!, 0.5);
      id = Abilities.get(id).next;
    }
    for (const f of foes) w.status(f, 'freeze', 2, { src: p });
    cast(w, p, weapon.heavy, foes[0]!, 0.9);
  };
  for (const id of all) {
    p.hp = p.stats.maxHp * 0.6;
    b.hp = b.stats.maxHp * 0.4;
    cast(w, p, id, foes[0]!, 1.2);
    note();
    chain();
    note();
    for (const st of ['mark', 'burn', 'poison', 'bleed', 'chill', 'shock', 'wet', 'weaken', 'curse', 'vulnerable'] as const)
      w.status(foes[1]!, st, 6, { src: b });
    chain();
    note();
    // Treffer einstecken, blocken, parieren, ausweichen
    p.action = null;
    w.damage(foes[0]!, p, { amount: p.stats.maxHp * 0.15, flat: true, element: 'shadow' });
    run(w, 0.1);
    input(w, p.id, { aimX: foes[0]!.x, aimZ: foes[0]!.z, buttons: BTN.guard });
    run(w, 0.8);
    w.damage(foes[0]!, p, { amount: 20, flat: true, element: 'physical' });
    input(w, p.id, {});
    run(w, 0.5);
    input(w, p.id, { aimX: foes[0]!.x, aimZ: foes[0]!.z, buttons: BTN.guard });
    run(w, 0.05);
    w.damage(foes[0]!, p, { amount: 20, flat: true, element: 'physical' });
    note();
    input(w, p.id, {});
    run(w, 0.3);
    p.stamina = p.stats.maxStamina;
    input(w, p.id, { mx: -1, buttons: BTN.dodge });
    run(w, 0.05);
    w.damage(foes[0]!, p, { amount: 20, flat: true, element: 'physical' });
    run(w, 0.4);
    input(w, p.id, {});
    note();
    cast(w, p, id, foes[0]!, 0.5);
    note();
    stagger(w, foes[0]!);
    chain();
    note();
    for (const f of foes) {
      f.hp = 1;
      w.damage(p, f, { amount: 1, element: 'physical' });
    }
    run(w, 0.6);
    note();
    const nx = w.map.rooms[0]!;
    p.x = p.px = nx.x;
    p.z = p.pz = nx.z;
    b.x = b.px = nx.x - 1.5;
    b.z = b.pz = nx.z;
    if (p.downed || b.downed) {
      p.downed = b.downed = false;
    }
    foes = pack();
    w.state.run.phase = 'active';
  }
  p.hp = p.stats.maxHp * 0.2;
  cast(w, p, weapon.heavy, foes[0]!, 0.8);
  note();
  w.damage(foes[0]!, p, { amount: 1e6, flat: true, element: 'physical' });
  run(w, 0.2);
  note();
  return log.join('|');
}
