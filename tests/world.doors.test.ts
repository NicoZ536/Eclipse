import { THAW } from '../src/sim/world/doors';
import { describe, expect, it } from 'vitest';
import { DOOR_IDS, type DoorId } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { DOORS, DOOR_SIGHT } from '../src/data/doors';
import { doorFor } from '../src/meta/doors';
import { World } from '../src/sim/World';
import { bareLevel, generateLevel } from '../src/sim/world/generator';
import { annexOf, withDoor } from '../src/sim/world/gen/annex';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { startFight } from '../src/sim/world/encounters';
import { use } from '../src/sim/world/interactables';
import { run, setupFor } from './helpers';

const spec = (id: DoorId, seed: number) => ({ regionId: DOORS[id].region, seed, difficulty: 'wanderer' as const, buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } });
const SEEDS = Array.from({ length: 24 }, (_, i) => i * 7 + 1), doorIn = (l: LevelMap['interactables'], exit = false) => l.find((i) => i.kind === 'ice_door' && !!i.data.exit === exit)!;

describe('Karte mit vereister Tür', () => {
  it.each(DOOR_IDS)('%s: die alte Karte bleibt Zelle für Zelle, Tür und Ort sind erreichbar und getrennt', (id) => {
    let found = 0;
    for (const seed of SEEDS) {
      const old = bareLevel(spec(id, seed)), keep = old.solid.slice(), map = withDoor(old, id), room = annexOf(map); if (!room) { expect(map).toBe(old); continue; } found++;
      expect(map.w).toBe(old.w); expect(map.solid.subarray(0, keep.length)).toEqual(keep); expect(map.rooms.slice(0, old.rooms.length)).toEqual(old.rooms); expect(map.solid).toHaveLength(map.w * map.h); expect(map.ground).toHaveLength(map.w * map.h);
      const mask = walkMask(map, 0.5), outside = flood(mask, map.w, map.spawn.x, map.spawn.z), inside = flood(mask, map.w, room.x, room.z), door = doorIn(map.interactables), exit = doorIn(map.interactables, true);
      expect(reached(outside, map.w, door.x, door.z, 1.6), `Tür ${seed}`).toBe(true); expect(outside.some((v, i) => v && inside[i])).toBe(false);
      for (const i of map.interactables) if (i.roomId === room.id) expect(reached(inside, map.w, i.x, i.z, i.radius + 0.9), `${i.kind} ${seed}`).toBe(true);
      // Die Tür steht vor festem Boden, nicht frei im Raum
      expect(map.solid[Math.floor(door.z - Math.cos(door.rot) * 1.8) * map.w + Math.floor(door.x - Math.sin(door.rot) * 1.8)]).toBe(1); expect(exit.roomId).toBe(room.id);
      let free = 0, all = 0; for (let a = 0; a < 64; a++) for (const d of [2, 5, room.r * 0.6]) { all++; free += +reached(inside, map.w, room.x + Math.sin(a / 10.2) * d, room.z + Math.cos(a / 10.2) * d, 0.4); } expect(free / all).toBeGreaterThan(0.95);
    }
    expect(found / SEEDS.length).toBeGreaterThan(0.9);
  });
  it('gleicher Startwert, gleiche Tür', () => { const a = withDoor(bareLevel(spec('mill', 5))), b = withDoor(bareLevel(spec('mill', 5))); expect(b).toEqual(a); });
});

describe('Hinein und wieder hinaus', () => {
  /** Gruppe vor der Tür, die übrige Karte schläft */
  const party = (n: number, lantern = true) => {
    const map = withDoor(bareLevel(spec('mill', 3)), 'mill'), w = new World(spec('mill', 3), map); w.mem.spawned = Object.fromEntries(map.rooms.map((r) => [r.id, true]));
    const ps = Array.from({ length: n }, (_, k) => w.addPlayer(setupFor(k % 2 ? 'arcanist' : 'guardian', { story: lantern ? ['boss_frost_nurse'] : [] }))), door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!, exit = w.state.interactables.find((i) => i.data.exit)!, room = annexOf(map)!;
    for (const p of ps) { const q = w.freeSpot(door.x + Math.sin(door.rot) * 1.6, door.z + Math.cos(door.rot) * 1.6, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; } w.drain();
    const inside = () => ps.map((p) => Math.hypot(p.x - room.x, p.z - room.z) < room.r), go = () => { use(w, door, ps[0]!); const d = w.drain().find((e) => e.type === 'dialog'); if (d?.type === 'dialog') w.command(ps[0]!.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'enter' }); for (let k = 0; k < THAW * 60 + 5 && !w.mem.door; k++) w.step(); return d; };
    return { w, ps, door, exit, room, inside, go };
  };
  it('ohne Laterne bleibt sie zu und sagt, was fehlt', () => {
    const { w, ps, door, inside } = party(1, false); use(w, door, ps[0]!); const ev = w.drain(); expect(ev.some((e) => e.type === 'dialog')).toBe(false); expect(ev.some((e) => e.type === 'toast' && /keinem gewöhnlichen Feuer/.test(e.text))).toBe(true); expect(door.state).toBe(0); expect(inside()).toEqual([false]);
  });
  it('der Sieg richtet Liegende auf und holt zu dritt auch Verblutete zurück', () => {
    const { w, ps, inside, go } = party(3); go(); run(w, 3); const boss = w.state.actors.find((a) => a.boss)!; ps[1]!.dead = true; ps[1]!.hp = 0; w.clearStatus(ps[2]!, 'invulnerable'); w.damage(null, ps[2]!, { amount: 1e9, flat: true, element: 'physical' }); expect(ps[2]!.downed).toBe(true); ps[0]!.stats.maxHp = ps[0]!.hp = 1e7;
    for (let k = 0; k < 5 && !boss.dead; k++) { w.clearStatus(boss, 'invulnerable'); w.damage(ps[0]!, boss, { amount: 1e9, flat: true, element: 'arcane' }); run(w, 3); } expect(boss.dead).toBe(true); run(w, 1); expect(ps.map((p) => w.isAlive(p))).toEqual([true, true, true]); expect(inside()).toEqual([true, true, true]);
  });
  it('bricht beim Auftauen draußen ein Kampf los, geht es erst nach ihm hinein, und danach auch wieder hinaus', () => {
    const map = withDoor(bareLevel(spec('mill', 3)), 'mill'), w = new World(spec('mill', 3), map); w.mem.spawned = Object.fromEntries(map.rooms.map((r) => [r.id, true])); const ps = [0, 1].map(() => w.addPlayer(setupFor('guardian', { story: ['boss_frost_nurse'] }))), door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!, exit = w.state.interactables.find((i) => i.data.exit)!, room = annexOf(map)!;
    for (const p of ps) { const q = w.freeSpot(door.x + Math.sin(door.rot) * 1.6, door.z + Math.cos(door.rot) * 1.6, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; p.stats.maxHp = p.hp = 1e7; } w.drain(); use(w, door, ps[0]!); const d = w.drain().find((e) => e.type === 'dialog'); if (d?.type === 'dialog') w.command(ps[0]!.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'enter' });
    const near = map.rooms.filter((r) => r !== room && r.type === 'combat').sort((a, b) => Math.hypot(a.x - door.x, a.z - door.z) - Math.hypot(b.x - door.x, b.z - door.z))[0]!, fight = startFight(w, near.id, { kind: 'arena', lock: true, waves: [[{ id: 'lost' }]] });
    run(w, THAW + 1); expect(w.mem.door ?? null).toBeNull(); expect(w.mem.thaw).toBeTruthy(); for (const id of fight.ids) w.damage(null, w.actor(id)!, { amount: 1e9, flat: true, element: 'physical' }); run(w, 2.5); expect(fight.done).toBe(true); expect(w.mem.door?.id).toBe('mill');
    // Gelangt die Gruppe nach dem Sieg anders hinaus, ist der Besuch trotzdem zu Ende.
    w.mem.door.won = true; for (const p of ps) { const q = w.freeSpot(map.spawn.x, map.spawn.z, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; } run(w, 1.5); expect(w.mem.door).toBeNull(); expect(door.state).toBe(2); expect(exit).toBeTruthy(); expect(w.state.run.objective).not.toBe('Geht wieder hinaus');
  });
  it.each([1, 2, 3, 4])('%i Spieler: gemeinsam hinein, erst nach dem Sieg hinaus, die Tür ist danach leer', (n) => {
    const keep = DOORS.mill.warden; DOORS.mill.warden = 'snow_warden';
    try {
      const { w, ps, door, exit, room, inside, go } = party(n), d = go(); expect(d?.type === 'dialog' && d.dialog.options[0]!.desc).toContain(DOORS.mill.rule); expect(inside()).toEqual(ps.map(() => true)); expect(door.state).toBe(1); expect(exit.prompt, 'während des Kampfs kein Schild am Ausgang').toBe('');
      for (const p of ps) p.stats.maxHp = p.hp = 1e7; run(w, 3); expect(inside(), 'niemand wird zurückgeholt').toEqual(ps.map(() => true)); const boss = w.state.actors.find((a) => a.boss)!; expect(boss.mem.den).toMatchObject({ x: room.x, z: room.z }); expect(w.state.run.objective).toContain(boss.name);
      // Wer draußen steht (Nachzügler), kommt nach
      ps[0]!.x = ps[0]!.px = w.map.spawn.x; ps[0]!.z = ps[0]!.pz = w.map.spawn.z; run(w, 2); expect(inside()).toEqual(ps.map(() => true));
      w.clearStatus(boss, 'invulnerable'); for (let k = 0; k < 4 && !boss.dead; k++) { w.damage(ps[0]!, boss, { amount: 1e9, flat: true, element: 'arcane' }); run(w, 4); w.clearStatus(boss, 'invulnerable'); } expect(boss.dead).toBe(true); run(w, 2);
      expect(w.state.interactables.some((i) => i.kind === 'chest' && i.roomId === room.id)).toBe(true); expect(w.state.run.objective).toBe('Geht wieder hinaus'); expect(exit.prompt).toBe('Hinausgehen'); expect(w.state.run.bossDown ?? false).toBe(false);
      use(w, exit, ps[0]!); expect(inside()).toEqual(ps.map(() => false)); expect(door.state).toBe(2); run(w, 1); expect(inside()).toEqual(ps.map(() => false)); expect(ps.every((p) => Math.hypot(p.x - door.x, p.z - door.z) < 6)).toBe(true);
    } finally { DOORS.mill.warden = keep; }
  });
});

describe('Bemerken und finden', () => {
  const quest = (seed: number, lamp = false) => ({ ...spec('mill', seed), quest: { id: 'woods_fog', kind: 'traces' as const, step: 'free' as const, stage: 0, level: 2, site: 'w_see' }, ...doorFor([lamp ? ['boss_frost_nurse'] : []], 'woods', seed, true) });
  it('auf jeder zweiten Auftragskarte steht eine Tür zum Ansehen, sonst ändert sich nichts', () => {
    const plain = generateLevel(quest(3)), map = generateLevel(quest(4)); expect(plain.interactables.some((i) => i.kind === 'ice_door')).toBe(false); expect(generateLevel(quest(4, true)).interactables.some((i) => i.kind === 'ice_door')).toBe(false);
    const door = map.interactables.find((i) => i.kind === 'ice_door')!; expect(door.data.shut).toBe(true); expect(annexOf(map)).toBeUndefined(); expect({ ...map, interactables: map.interactables.filter((i) => i !== door) }).toEqual(bareLevel(quest(4)));
    // Wer mit Laterne bei einem Auftrag mitreist, erfährt, wann es geht
    for (const [lamp, says] of [[false, /keinem gewöhnlichen Feuer/], [true, /freien Expedition/]] as const) { const w = new World(quest(4), map), p = w.addPlayer(setupFor('guardian', { story: lamp ? ['boss_frost_nurse'] : [] })), d = w.state.interactables.find((i) => i.kind === 'ice_door')!; use(w, d, p); const ev = w.drain(); expect(ev.some((e) => e.type === 'dialog')).toBe(false); expect(ev.some((e) => e.type === 'toast' && says.test(e.text))).toBe(true); }
  });
  it('zuerst kommt die Tür, hinter der noch jemand schläft; danach bleibt der Ort leer', () => {
    for (let s = 1; s < 30; s++) { expect(doorFor([['door_mill']], 'woods', s).door).toEqual({ id: 'lodge' }); expect(doorFor([['door_mill', 'door_lodge'], ['door_lodge']], 'woods', s).door).toEqual({ id: 'mill' }); expect(doorFor([['door_mill', 'door_lodge']], 'woods', s).door!.empty).toBe(true); }
    expect(new Set(Array.from({ length: 20 }, (_, s) => doorFor([[]], 'woods', s).door!.id)).size).toBe(2); expect(doorFor([[]], 'citadel', 1)).toEqual({});
    const at = (empty?: true) => generateLevel({ ...spec('mill', 5), door: { id: 'mill', ...(empty ? { empty } : {}) } }).props.filter((p) => p.kind === 'frozen_traveler').length; expect(at()).toBeGreaterThan(0); expect(at(true)).toBe(0);
  });
  it('jemand macht einmal darauf aufmerksam: ohne Laterne und noch einmal mit ihr', () => {
    const map = withDoor(bareLevel(spec('mill', 3)), 'mill'), say = (story: string[]) => { const w = new World(spec('mill', 3), map); w.mem.spawned = Object.fromEntries(map.rooms.map((r) => [r.id, true])); const p = w.addPlayer(setupFor('guardian', { story })), d = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!, q = w.freeSpot(d.x + Math.sin(d.rot) * 3, d.z + Math.cos(d.rot) * 3, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; const out: string[] = []; for (let k = 0; k < 8; k++) out.push(...run(w, 0.5).flatMap((e) => (e.type === 'bark' ? [e.text] : []))); return out.filter((t) => Object.values(DOOR_SIGHT).some((l) => l.text === t)); };
    expect(say([])).toEqual([DOOR_SIGHT.before.text]); expect(say(['door_near'])).toEqual([]); expect(say(['door_near', 'boss_frost_nurse'])).toEqual([DOOR_SIGHT.lantern.text]); expect(say(['door_warm', 'boss_frost_nurse'])).toEqual([]);
  });
});
