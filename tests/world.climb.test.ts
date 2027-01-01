/** Die Kette hinauf: Karte über viele Startwerte, Zug der Kette, Bolzen, Lasten, Schmiede und die Kette des Tages. */
import { bars } from '../src/sim/world/shared';
import { describe, expect, it } from 'vitest';
import type { ClassId } from '../src/contracts/ids';
import type { Actor, DialogSpec, LevelMap } from '../src/contracts/sim';
import { mustPick } from '../src/ui/panels/dialog';
import { BURDENS, dayBurdens, daySeed, isDay, kindAt, RING, smithAt } from '../src/data/chain';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { boltsOf, loose } from '../src/sim/world/climb/tasks';
import { ROUTES, TASKS, firstRoute, offersAt, type Task } from '../src/data/climb';
import { InteractableHandlers } from '../src/sim/registry';
import { HOLD, ringsOf, SLIDE, warn, WARN } from '../src/sim/world/climb/pull';
import { blockedRoads, run, setupFor, spec } from './helpers';

const maps = Array.from({ length: 60 }, (_, i) => generateLevel(spec('skychain', i < 30 ? i + 1 : i * 7919 + 3)));
const each = (fn: (m: LevelMap, name: string) => void) => { for (const m of maps) fn(m, `Startwert ${m.seed}`); };
const pack = (m: LevelMap) => JSON.stringify({ ...m, solid: [...m.solid].join(''), ground: [...m.ground].join(''), fill: [...m.fill].join('') });
const CREW: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'];
/** Welt mit `n` Helden, die unverwundbar an einem Platz des Rings stehen */
function at(place: number, n = 1, o: { seed?: number; day?: string; height?: number; hp?: number } = {}) {
  const w = new World({ ...spec('skychain', o.seed ?? 5), ...(o.day ? { climb: { day: o.day } } : {}) }), hs = CREW.slice(0, n).map((c) => w.addPlayer(setupFor(c))); w.step();
  const m = w.mem.climb, r = w.map.rooms[place % RING]!; m.at = place; w.state.run.climb!.height = o.height ?? place - 1 - Math.floor(place / 6); hs.forEach((h, i) => put(w, h, r.x + i * 1.2, r.z)); return { w, hs, m, r };
}
const put = (w: World, a: Actor, x: number, z: number) => { const f = w.freeSpot(x, z, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; };
const foes = (w: World) => w.state.actors.filter((a) => a.team === 'foes' && !a.dead);
const slay = (w: World, h: Actor) => { for (const a of foes(w)) w.damage(h, a, { amount: 1e7, flat: true, element: 'physical' }); };
/** Benutzt alles, was der Ablauf auf diesem Glied gerade hergibt */
const work = (w: World, h: Actor) => { for (const o of w.state.interactables) if (o.kind === 'beat' && o.roomId === w.mem.climb.at % RING && o.prompt && InteractableHandlers.get('beat').canUse?.(w, o, h)) InteractableHandlers.get('beat').use(w, o, h); };
/** Räumt den laufenden Kampf bis zum Ende; Bolzen löst es mit, wenn `bolts` steht. */
function clear(w: World, h: Actor, bolts = true) { const c = w.state.run.climb!, from = c.height, born: string[] = []; for (let i = 0; i < 9000 && c.height === from; i++) { slay(w, h); for (const b of boltsOf(w, w.mem.climb.at % RING)) if (bolts && b.state === 0 && b.data.on) b.state = 2; if (bolts && i % 10 === 0) work(w, h); h.hp = h.stats.maxHp; w.step(); for (const e of w.drain()) { if (e.type === 'spawn') { const a = w.actor(e.actorId); if (a?.team === 'foes') born.push(a.defId + a.elite.join()); } } } return born; }

describe('Die Kette hinauf: Karte', () => {
  it('ist ein Ring aus zwölf Plätzen: Rast, vier Glieder, Amboss, und das zweimal', () => each((m, n) => {
    const ring = m.rooms.slice(0, RING); expect(ring.map((r) => kindAt(r.id)).join(' '), n).toBe('rest link link link link forge rest link link link link forge');
    for (const r of ring) expect([...r.links].sort((a, b) => a - b), `${n} ${r.name}`).toEqual([(r.id + RING - 1) % RING, (r.id + 1) % RING].sort((a, b) => a - b));
  }));
  it('macht jeden Platz und jedes Objekt erreichbar', () => each((m, n) => {
    const seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z); for (const r of m.rooms) expect(reached(seen, m.w, r.x, r.z, 6), `${n} ${r.name}`).toBe(true); for (const i of m.interactables) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${n} ${i.kind}`).toBe(true); expect(blockedRoads(m), n).toEqual([]);
  }));
  it('hat auf jedem Kampfplatz drei bis vier Halteringe mit Platz für vier und auf jedem Glied drei Bolzen', () => each((m, n) => {
    const mask = walkMask(m, 0.5); for (const r of m.rooms) {
      const own = (k: string) => m.interactables.filter((i) => i.roomId === r.id && i.kind === k), rings = own('hold_ring'); if (kindAt(r.id) === 'rest') { expect(rings.length, `${n} ${r.name}`).toBe(0); expect(own('campfire').length, `${n} ${r.name}`).toBe(1); continue; }
      expect(rings.length, `${n} ${r.name}`).toBeGreaterThanOrEqual(3); expect(rings.length, `${n} ${r.name}`).toBeLessThanOrEqual(4); expect(own('chain_bolt').length, `${n} ${r.name}`).toBe(kindAt(r.id) === 'link' ? 3 : 0);
      for (const o of rings) { let free = 0, all = 0; for (let z = -HOLD; z <= HOLD; z += 0.5) for (let x = -HOLD; x <= HOLD; x += 0.5) if (Math.hypot(x, z) < HOLD - 0.3) { all++; free += +!mask[Math.floor((o.z + z) * 2) * m.w * 2 + Math.floor((o.x + x) * 2)]!; } expect(free / all, `${n} Ring in ${r.name}`).toBeGreaterThan(0.5); }
    }
  }));
  it('Tore machen jeden Platz dicht, und jeder Platz hat welche', () => each((m, n) => {
    for (const r of m.rooms) { const g = m.gates.filter((q) => bars(q, r.id)); if (kindAt(r.id) === 'rest') continue; expect(r.tags, `${n} ${r.name}`).not.toContain('leaky'); expect(g.length, `${n} ${r.name}`).toBe(2); const seen = flood(walkMask(m, 0.3, g), m.w, r.x, r.z); for (const o of m.rooms) if (o.id !== r.id) expect(reached(seen, m.w, o.x, o.z, 1.5), `${n} ${r.name} -> ${o.name}`).toBe(false); }
  }));
  it('hat am Start Platz, Licht und nicht zu viele Requisiten', () => each((m, n) => { const mask = walkMask(m, 0.5); let free = 0; for (let k = 0; k < 24; k++) free += +!mask[Math.floor((m.spawn.z + Math.cos(k / 3.82) * 3.4) * 2) * m.w * 2 + Math.floor((m.spawn.x + Math.sin(k / 3.82) * 3.4) * 2)]!; expect(free, n).toBe(24); expect(m.rooms.every((r) => r.name.length > 3)).toBe(true); expect(new Set(m.rooms.map((r) => r.name)).size, n).toBe(m.rooms.length); expect(m.lights.length, n).toBeGreaterThan(20); expect(m.props.length, n).toBeGreaterThan(150); expect(m.props.length, n).toBeLessThan(1400); }));
  it('ist deterministisch', () => { for (const s of [1, 5, 77]) expect(pack(generateLevel(spec('skychain', s)))).toBe(pack(generateLevel(spec('skychain', s)))); });
});

describe('Die Kette zieht an', () => {
  const pullIn = (n: number) => { const o = at(1, n); o.w.mem.climb.phase = 'rest'; o.m.asking = true; return o; };
  it('wer an einem Ring steht, bleibt stehen, die anderen rutschen in Zugrichtung und verlieren etwas Leben', () => {
    const { w, hs, r } = pullIn(2), [a, b] = hs as [Actor, Actor], ring = ringsOf(w, r.id)[0]!; put(w, a, ring.x + 1, ring.z); put(w, b, r.x, r.z); const from = { x: b.x, z: b.z }, stay = { x: a.x, z: a.z };
    w.mem.climb.phase = 'fight'; w.mem.climb.fought = false; w.mem.climb.pullAt = 1e9; expect(warn(w, r, Math.PI / 2)).toBe(true); expect(warn(w, r, 0)).toBe(false); expect(ringsOf(w, r.id).every((i) => i.state === 1)).toBe(true); run(w, WARN + 1.2);
    expect(Math.hypot(a.x - stay.x, a.z - stay.z)).toBeLessThan(0.3); expect(a.hp).toBe(a.stats.maxHp); expect(b.x - from.x).toBeGreaterThan(SLIDE * 0.6); expect(b.hp).toBeLessThan(b.stats.maxHp); expect(b.hp).toBeGreaterThan(b.stats.maxHp * 0.9); expect(ringsOf(w, r.id).every((i) => i.state === 0)).toBe(true);
  });
  it('bringt niemanden um und reißt auch Gegner mit', () => {
    const { w, hs, r } = pullIn(1), h = hs[0]!; h.hp = h.stats.maxHp * 0.03; put(w, h, r.x - 2, r.z); const foe = w.spawnEnemy('sol_shield' as never, r.x + 1, r.z, { level: 5, roomId: r.id }); w.status(foe, 'stun', 9); const x = foe.x; const hp = h.hp;
    w.mem.climb.phase = 'fight'; w.mem.climb.pullAt = 1e9; w.status(h, 'invulnerable', WARN - 0.4); warn(w, r, Math.PI / 2); run(w, WARN + 0.6); expect(h.hp).toBeGreaterThanOrEqual(hp); expect(h.dead || h.downed).toBeFalsy(); expect(foe.x - x).toBeGreaterThan(1.5);
  });
});

describe('Aufstieg', () => {
  it('öffnet immer nur den nächsten Platz, zählt Glieder und hält am Rastplatz an', () => {
    const { w, hs } = at(1), h = hs[0]!, c = w.state.run.climb!; c.height = 0;
    for (let k = 1; k <= 5; k++) { const r = w.map.rooms[k]!; put(w, h, r.x, r.z); w.status(h, 'invulnerable', 999); clear(w, h); expect(c.height, `Glied ${k}`).toBe(k); }
    const rest = w.map.rooms[6]!; put(w, h, rest.x, rest.z); run(w, 0.2); expect(w.mem.climb.phase).toBe('rest'); expect(w.state.interactables.filter((i) => i.kind === 'exit_portal' && i.roomId === 6)).toHaveLength(1); expect(w.state.run.cleared.filter((id) => id >= 1 && id <= 5)).toEqual([]); // wächst nach
    expect(c.smiths).toBe(1); expect(w.state.run.phase).toBe('active');
  }, 60000);
  it('Bolzen: Erst wenn alle drei lose sind, ist das Glied geschafft', () => {
    const { w, hs, r } = at(2, 1, { height: 1 }); w.state.run.climb!.route = 'stairs'; const h = hs[0]!, c = w.state.run.climb!; w.status(h, 'invulnerable', 999); run(w, 0.1); expect(boltsOf(w, r.id).every((b) => b.data.on)).toBe(true);
    clear(w, h, false); expect(c.height).toBe(1); expect(w.state.run.objective).toContain('Löst die Bolzen (0/3)'); for (const b of boltsOf(w, r.id)) b.state = 2; expect(loose(boltsOf(w, r.id))).toBe(3); run(w, 0.1); expect(c.height).toBe(2);
  }, 60000);
  it('Strecken wechseln: Nie zwei gleiche Aufgaben oder Strecken hintereinander, neue Strecken kommen sofort zur Wahl', () => {
    for (const r of ROUTES) for (let k = 1; k < 4; k++) expect(r.tasks[k], r.id).not.toBe(r.tasks[k - 1]);
    for (let s = 1; s < 200; s++) { let prev = firstRoute(s); expect(prev.from).toBe(0); for (let rest = 1; rest < 9; rest++) { const l = offersAt(s, rest, rest * 5, prev.id, []); expect(l).toHaveLength(3); expect(l.filter((o) => o.burden)).toHaveLength(1); expect(new Set(l.map((o) => o.route.id)).size).toBe(3); expect(l.some((o) => o.route.id === prev.id || o.route.from > rest * 5)).toBe(false); for (const n of ROUTES) if (n.from === rest * 5) expect(l.map((o) => o.route.id)).toContain(n.id); expect(offersAt(s, rest, rest * 5, prev.id, [], true)).toHaveLength(Math.min(4, ROUTES.filter((o) => o.from <= rest * 5).length - 1)); prev = l[rest % 2]!.route; } expect(offersAt(s, 1, 5, 'stairs', BURDENS.map((b) => b.id)).every((o) => !o.burden)).toBe(true); }
  });
  it('jede Aufgabe läuft auf jedem Glied bis zum Ende und räumt hinter sich auf', () => {
    for (const task of Object.keys(TASKS) as Task[]) for (const [place, seed] of [[1, 3], [8, 41]] as const) {
      const { w, hs, m } = at(place, 1, { seed, height: place - 1 - Math.floor(place / 6) }), h = hs[0]!, c = w.state.run.climb!, from = c.height; w.status(h, 'invulnerable', 1e4); (c as { route: string }).route = 'stairs'; const own = ROUTES[0]!.tasks as unknown as Task[], keep = [...own]; own.fill(task);
      try { run(w, 0.1); } finally { own.splice(0, 4, ...keep); } expect(m.task, `${task} ${place}`).toBe(task); expect(!!m.beat, task).toBe(!!TASKS[task].beat);
      clear(w, h);
      expect(c.height, `${task} ${place}`).toBe(from + 1); expect(w.state.gates.filter((g) => g.roomId === place && !g.closed).length, task).toBeGreaterThan(0);
    }
  }, 240000);
  it('Wer wählt, kann gehen: Dann wird der Nächste gefragt', () => {
    const { w, hs, m } = at(6, 2, { height: 5 }); run(w, 0.2); expect(m.asked).toBe(hs[0]!.id); hs[0]!.mem.absent = true; run(w, 0.2); expect(m.asked).toBe(hs[1]!.id); const l = m.offers; w.command(hs[1]!.id, { cmd: 'dialog', dialogId: 'burden_1', option: 'way_2' }); run(w, 0.1);
    expect(w.state.run.climb!.route).toBe(l[2].route.id); expect(w.state.run.climb!.burdens).toEqual([l[2].burden]); run(w, 1); expect(m.phase).toBe('walk');
  });
  it('die Strecke muss gewählt werden: Schließen wählte sonst stillschweigend die erste', () => {
    const { w } = at(6, 2, { height: 5 }); let spec: DialogSpec | undefined; for (let i = 0; i < 12 && !spec; i++) { w.step(); for (const e of w.drain()) if (e.type === 'dialog' && e.dialog.id.startsWith('burden')) spec = e.dialog; }
    expect(mustPick(spec!)).toBe('Wähle eine Strecke.'); expect(mustPick({ kind: 'choice', options: [] })).toBe('');
  });
  it('eine Last macht den Lohn größer und jede gibt es nur einmal', () => {
    const { w, hs } = at(6, 2, { height: 5 }), base = w.mem.rewardBase as number, [h] = hs as [Actor]; run(w, 0.1); expect(w.mem.climb.asking).toBe(true); w.command(h.id, { cmd: 'dialog', dialogId: 'burden_1', option: 'way_0' });
    run(w, 0.1); expect(w.state.run.climb!.burdens).toEqual([]); expect(w.mem.reward).toBeCloseTo(base); expect(new Set(BURDENS.map((b) => b.id)).size).toBe(6);
  });
  for (const n of [1, 2, 3, 4]) it(`Schmiede: Halten sich alle ${n} fest, liegt der Schmied offen, sonst nicht`, () => {
    for (const held of [true, false]) for (const [place, id, move] of [[5, 'chain_daughter', 'wk_tug'], [11, 'chain_father', 'ar_tug']] as const) {
      const { w, hs, r } = at(place, n, { height: place === 5 ? 4 : 9 }), all = () => { const ring = ringsOf(w, r.id)[0]!; hs.forEach((h, i) => { h.hp = h.stats.maxHp; w.status(h, 'invulnerable', held ? 1 : 0.01); if (held) { const f = w.freeSpot(ring.x + Math.sin(i * 1.6) * 1.2, ring.z + Math.cos(i * 1.6) * 1.2, h.radius); h.x = f.x; h.z = f.z; } }); };
      for (const h of hs) w.status(h, 'invulnerable', 999); for (let i = 0; i < 900 && !foes(w).some((a) => a.defId === id); i++) { slay(w, hs[0]!); w.step(); } const boss = foes(w).find((a) => a.defId === id)!; expect(boss, id).toBeTruthy(); expect(smithAt(place === 5 ? 0 : 1)).toBe(id); boss.stats.maxHp = 1e6; boss.hp = 5e5; let open = false, tugs = 0;
      for (let i = 0; i < 60 * 45 && !(open || (tugs && !held && !w.state.run.climb!.pull && w.mem.pulled)); i++) { all(); if (!held) for (const h of hs) { const f = w.freeSpot(r.x, r.z, h.radius); if (w.state.run.climb!.pull) { h.x = f.x; h.z = f.z; h.statuses = h.statuses.filter((s) => s.id !== 'invulnerable'); } } w.step(); tugs ||= +(boss.action?.id === move); if (w.has(boss, 'vulnerable')) open = true; }
      expect(tugs, `${id} zieht`).toBe(1); expect(open, `${id} ${held}`).toBe(held);
    }
  }, 120000);
});

describe('Kette des Tages', () => {
  it('hängt nur am Datum: gleiche Karte, gleiche Gegner, gleiche Lasten; ein anderer Tag ist anders', () => {
    expect(isDay('2026-12-24')).toBe(true); for (const no of ['2026-13-01', '24.12.2026', '', 7, null]) expect(isDay(no)).toBe(false); const day = '2026-12-24', seed = daySeed(day); expect(pack(generateLevel(spec('skychain', seed)))).not.toBe(pack(generateLevel(spec('skychain', daySeed('2026-12-25')))));
    const seen = (waste: number) => { const w = new World({ ...spec('skychain', seed), climb: { day } }), h = w.addPlayer(setupFor('guardian')); w.status(h, 'invulnerable', 1e4); for (let i = 0; i < waste; i++) w.rng.next(); const out: string[] = []; for (let k = 1; k <= 4; k++) { const r = w.map.rooms[k]!; put(w, h, r.x, r.z); out.push(clear(w, h).sort().join(' ')); } return out; };
    const one = seen(0); expect(one.every((l) => l.length > 5)).toBe(true); expect(seen(37)).toEqual(one); expect(dayBurdens(day)).toEqual(dayBurdens(day)); expect(dayBurdens(day)).toHaveLength(2);
  }, 60000);
  it('Lasten kommen ohne Wahl am dritten und siebten Rastplatz', () => {
    const day = '2026-12-24', { w, hs, m } = at(6, 1, { seed: daySeed(day), day, height: 5 }), c = w.state.run.climb!; expect(c.day).toBe(day); const got: number[] = [];
    for (let k = 1; k <= 8; k++) { m.at = k * 6; m.phase = 'walk'; const r = w.map.rooms[(k * 6) % RING]!; put(w, hs[0]!, r.x, r.z); run(w, 0.8); expect(m.asking).toBeFalsy(); got.push(c.burdens.length); } expect(got).toEqual([0, 0, 1, 1, 1, 1, 2, 2]); expect(c.burdens).toEqual(dayBurdens(day));
  });
});
