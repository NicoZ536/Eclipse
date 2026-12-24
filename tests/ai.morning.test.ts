/** Gegner im Land im Morgen: Arsenal, faire Ansagen und wie sie mit dem Licht umgehen. */
import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import type { ClassId, EnemyId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { Abilities, Enemies, Regions } from '../src/sim/registry';
import { covers, isLit, setCover } from '../src/sim/world/light';
import { damagePoise } from '../src/sim/combat/damage';
import { SNUFF_TIME } from '../src/data/enemies/morningland';
import { WAKE } from '../src/sim/ai/morning';
import { arenaWorld, drive, hero } from './ai.bot';
import { run } from './helpers';

const FOES: EnemyId[] = ['veil_walker', 'shutter_guard', 'night_moth', 'candle_snuffer', 'bell_footman', 'scarecrow'], level = Regions.get('morningland').level;
const world = (seed = 3) => { const w = arenaWorld({ region: 'morningland', seed, r: 16 }); w.state.interactables = []; return w; };
const cloth = (w: World, x: number, z: number, open = false, data = {}) => { const i = w.addInteractable({ kind: 'sun_cloth', x, z, rot: 0, radius: 0.9, state: 0, prompt: 'auf', hold: 0.8, roomId: 0, data }); if (open) setCover(w, i, true); return i; };
const each = (w: World, sec: number, fn: (ev: SimEvent[]) => void) => { for (let i = 0; i < sec * 60; i++) { w.step(); fn(w.drain()); } };
const tough = (a: Actor) => { a.stats.maxHp = a.hp = 1e6; return a; };
const at = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const foe = (w: World, id: EnemyId, x: number, z: number) => { const a = tough(w.spawnEnemy(id, x, z, { level, roomId: 0 })); a.mem.alert = true; return a; };

describe('Land im Morgen: Gegner', () => {
  it.each(FOES)('%s nutzt sein Arsenal und trifft einen reglosen Helden', (id) => {
    const seen = new Set<string>(); let hurt = 0;
    for (const n of [1, 3]) for (const seed of [3, 4]) {
      const w = world(seed), p = tough(hero(w, 'guardian', level)), i = cloth(w, 40, 29, true); at(p, 40, 42); for (let k = 0; k < n; k++) foe(w, id, 38 + k * 2, 37); if (id === 'bell_footman') foe(w, 'veil_walker', 42, 38);
      each(w, 45, (ev) => { for (const e of ev) { if (e.type === 'cast' && e.phase === 'active') seen.add(e.ability); if (e.type === 'hit' && e.dstId === p.id) hurt += e.amount; } if (w.state.tick % 400 === 0) { w.mem.snuffed = {}; setCover(w, i, true); if (id === 'bell_footman' || id === 'candle_snuffer') { const f = w.state.actors.find((a) => a.defId === id)!, s = w.freeSpot(f.x + 1, f.z, 0.45); at(p, s.x, s.z); } } });
    }
    expect(hurt).toBeGreaterThan(0); for (const a of Enemies.get(id).abilities) expect([...seen], `${id} nutzt ${a}`).toContain(a);
  });
  it('jeder Angriff kündigt sich an: leicht 0,45 s, schwer 0,8 s, Flächen ebenso', () => {
    for (const id of FOES) for (const k of Enemies.get(id).abilities) { const d = Abilities.get(k); expect(d.windup, k).toBeGreaterThanOrEqual(d.unblockable || d.tags.includes('heavy') || d.hits?.some((h) => h.heavy) ? 0.8 : 0.45); expect(d.name.length).toBeGreaterThan(3); }
    const w = world(), p = tough(hero(w, 'guardian', level)), seen = new Set<number>(); FOES.forEach((id, i) => foe(w, id, 34 + i * 2, 32)); each(w, 60, () => { void p; for (const z of w.state.zones) if (!seen.has(z.id)) { seen.add(z.id); if (z.team === 'foes' && z.mem.spec) expect(z.arm, z.look).toBeGreaterThanOrEqual(z.mem.spec.heavy ? 0.8 : 0.45); } });
  });
  it.each([['guardian'], ['guardian', 'arcanist'], ['guardian', 'arcanist', 'shade'], ['guardian', 'arcanist', 'shade', 'soulcaller']] as unknown as [ClassId, ...ClassId[]][])('ein gemischter Trupp ist zu besiegen, auch wenn alles im Licht steht (%s …)', (...classes) => {
    const list = classes as ClassId[], w = world(7), team = list.map((c) => hero(w, c, level)); if (team.length < 2) w.addCompanion(team[0]!.id, 'c_healer', level); for (const [x, z] of [[34, 30], [46, 30], [40, 40]] as const) cloth(w, x, z, true);
    const foes = (['veil_walker', 'veil_walker', 'night_moth', 'night_moth', 'shutter_guard', 'candle_snuffer', 'bell_footman', 'scarecrow'] as EnemyId[]).map((id, i) => w.spawnEnemy(id, 33 + i * 2, 27, { level, roomId: 0 })); let t = 0; for (; t < 200 && foes.some((f) => !f.dead) && w.state.run.phase === 'active'; t += 1 / 60) { team.forEach((h, k) => { if (w.actor(h.id)) drive(w, h, { seed: 7 + k }); }); w.step(); w.drain(); }
    expect(foes.filter((f) => !f.dead).map((f) => f.defId)).toEqual([]); expect(t).toBeLessThan(150);
  });
  it('Tuchgänger: Das Tuch schützt vor dem Licht, bis ein schwerer Treffer es herunterreißt', () => {
    const w = world(), p = tough(hero(w, 'guardian', level)); at(p, 52, 35); cloth(w, 40, 30, true); const a = foe(w, 'veil_walker', 40, 30); a.mem.next = 1e9; const pin = () => at(a, 40, 30); each(w, 1, pin);
    expect(a.shield).toBeGreaterThan(0); expect(w.has(a, 'sunstruck')).toBe(false); w.damage(p, a, { amount: 5, flat: true, element: 'physical' }); expect(a.shield).toBeGreaterThan(0); expect(a.mem.veiled).toBe(true);
    const hp = a.hp; w.damage(p, a, { amount: 5, flat: true, element: 'physical', heavy: true }); expect(a.shield).toBe(0); expect(a.hp).toBeLessThan(hp); let torn = false; each(w, 0.3, (ev) => { pin(); torn ||= ev.some((e) => e.type === 'fx' && e.fx === 'veil_torn'); }); expect(torn).toBe(true); expect(w.has(a, 'sunstruck')).toBe(true); expect(w.has(a, 'vulnerable')).toBe(true);
  });
  it('Tuchgänger: Auch viele leichte Treffer brauchen das Tuch auf', () => { const w = world(), p = tough(hero(w, 'guardian', level)); at(p, 52, 35); const a = foe(w, 'veil_walker', 40, 30); run(w, 0.5); a.shield = 4; w.damage(p, a, { amount: 50, flat: true, element: 'physical' }); run(w, 0.1); expect(a.mem.veiled).toBe(false); });
  it('Ladenträger: deckt vorn, von hinten nicht, und im Licht lässt er den Laden sinken', () => {
    const w = world(), p = tough(hero(w, 'guardian', level)), a = foe(w, 'shutter_guard', 40, 35); a.mem.next = 1e9; const hit = (dz: number) => { const from = a.hp; w.damage(p, a, { amount: 1000, flat: true, element: 'physical', canCrit: false, x: a.x, z: a.z + dz }); return from - a.hp; };
    const pin = () => { a.mem.next = 1e9; at(p, 40, 38.5); at(a, 40, 35); a.facing = 0; a.stamina = 100; }; each(w, 1, pin); expect(a.guarding).toBe(true); const front = hit(2), back = hit(-2); expect(front).toBeLessThan(back * 0.4);
    cloth(w, 40, 35, true); let low = false; each(w, 0.5, (ev) => { pin(); low ||= ev.some((e) => e.type === 'fx' && e.fx === 'shutter_lowered'); }); expect(a.guarding).toBe(false); expect(low).toBe(true); expect(hit(2)).toBeGreaterThan(back * 0.9);
  });
  it('Nachtfalter: fliegt aus dem Licht heraus und meidet ein Ziel im Licht, aber nicht für immer', () => {
    const w = world(), p = tough(hero(w, 'guardian', level)); at(p, 40, 35); cloth(w, 40, 35, true); const a = foe(w, 'night_moth', 41, 36); a.mem.next = 1e9; run(w, 3); expect(isLit(w, a.x, a.z)).toBe(false);
    a.mem.next = 0; let lit = 0, n = 0, stung = false; each(w, 60, (ev) => { at(p, 40, 35); n++; if (isLit(w, a.x, a.z)) lit++; stung ||= ev.some((e) => e.type === 'cast' && e.actorId === a.id); }); expect(lit / n).toBeLessThan(0.35); expect(stung).toBe(true);
    // Zum Vergleich: ohne Licht greift er viel öfter an.
    const count = (light: boolean) => { const w2 = world(5), q = tough(hero(w2, 'guardian', level)); if (light) cloth(w2, 40, 35, true); foe(w2, 'night_moth', 40, 27); let k = 0; each(w2, 60, (ev) => { at(q, 40, 35); k += ev.filter((e) => e.type === 'cast' && e.phase === 'windup').length; }); return k; }; expect(count(false)).toBeGreaterThan(count(true) * 1.8);
  });
  it('Kerzenlöscher: hängt je Kampf höchstens einen Platz zu, lange sichtbar angesagt, und nie den einer Bossarena', () => {
    const go = (arena: boolean, save: boolean) => { const w = world(), p = tough(hero(w, 'guardian', level)), l = [cloth(w, 36, 32, true, arena ? { arena: true } : {}), cloth(w, 46, 32, true, arena ? { arena: true } : {})]; at(p, 40, 46); for (const x of [39, 43]) foe(w, 'candle_snuffer', x, 33); let shown = 0, tries = 0; const seen = new Set<number>();
      each(w, 50, () => { at(p, 40, 46); for (const z of w.state.zones) if (z.look === 'shade_falling') { shown++; if (!seen.has(z.id)) { seen.add(z.id); tries++; } } if (save) for (const a of w.state.actors) if (a.action?.id === 'ks_snuff' && a.action.t > 1.2) damagePoise(w, a, 1e5); }); return { w, l, shown, tries }; };
    const a = go(false, false); expect(a.l.filter((i) => i.state === 0)).toHaveLength(1); expect(a.shown).toBeGreaterThan(SNUFF_TIME * 60 * 0.9); expect(a.tries).toBe(1); expect(a.w.state.zones.filter((z) => z.look === 'shade_cloth')).toHaveLength(1);
    const b = go(false, true); expect(b.l.every((i) => i.state === 1)).toBe(true); expect(b.tries).toBeGreaterThan(0); for (const z of b.w.state.zones) if (z.look === 'shade_falling') expect(b.w.actor(z.ownerId)?.action?.id).toBe('ks_snuff'); const c = go(true, false); expect(c.l.every((i) => i.state === 1)).toBe(true); expect(c.tries).toBe(0);
  });
  it('Glockendiener: macht andere schneller, sich selbst nicht, und hört auf, wenn er taumelt', () => {
    const w = world(), p = tough(hero(w, 'guardian', level)); at(p, 40, 45); const a = foe(w, 'bell_footman', 40, 30), b = foe(w, 'veil_walker', 42, 32); let hasty = false, ring = false; each(w, 6, () => { hasty ||= w.has(b, 'haste'); ring ||= w.state.zones.some((z) => z.look === 'bell_circle'); }); expect(hasty).toBe(true); expect(ring).toBe(true); expect(w.has(a, 'haste')).toBe(false);
    for (let i = 0; i < 30 * 60 && !(a.action?.id === 'bf_ring' && a.action.phase === 'active'); i++) w.step(); expect(a.action?.id).toBe('bf_ring'); damagePoise(w, a, 1e5); run(w, 0.1); expect(w.state.zones.some((z) => z.look === 'bell_circle')).toBe(false);
  });
  it('Vogelscheuche: steht reglos, bis man nah ist, und schlägt dann erst nach voller Ansage zu', () => {
    const w = world(), p = tough(hero(w, 'guardian', level)), a = tough(w.spawnEnemy('scarecrow', 40, 28, { level, roomId: -1 })); foe(w, 'night_moth', 44, 40); const x = a.x, z = a.z, f = a.facing; at(p, 40, 28 + WAKE + 4); a.mem.alert = true; each(w, 12, () => { at(p, 40, 28 + WAKE + 4); expect([a.x, a.z, a.facing, a.action]).toEqual([x, z, f, null]); });
    let woke = 0, first = 0, hurt = 0; each(w, 8, (ev) => { if (!hurt) at(p, 40, 28 + WAKE - 1); for (const e of ev) { if (e.type === 'fx' && e.fx === 'scarecrow_wakes') woke = w.state.time; if (e.type === 'cast' && e.actorId === a.id && e.phase === 'windup') first ||= w.state.time; if (e.type === 'hit' && e.srcId === a.id) hurt ||= w.state.time; } }); expect(woke).toBeGreaterThan(0); expect(first).toBeGreaterThan(woke + 0.9); expect(hurt).toBeGreaterThan(first + 0.85);
  });
  it('Vogelscheuche: ein Treffer weckt sie, und wenn sonst niemand mehr steht, wacht sie von selbst auf', () => {
    const w = world(), p = tough(hero(w, 'guardian', level)), a = tough(w.spawnEnemy('scarecrow', 40, 26, { level, roomId: 0 })), b = foe(w, 'veil_walker', 40, 40); run(w, 2); expect(a.mem.awake).toBeFalsy(); w.damage(p, a, { amount: 5, flat: true, element: 'physical' }); run(w, 0.1); expect(a.mem.awake).toBe(true);
    const w2 = world(), q = tough(hero(w2, 'guardian', level)), c = tough(w2.spawnEnemy('scarecrow', 40, 22, { level, roomId: 0 })); at(q, 40, 45); run(w2, 6); expect(c.mem.awake).toBe(true); void b;
  });
  it('verläuft bei gleichem Startwert gleich und hält nur JSON-fähigen Zustand', () => {
    const go = () => { const w = world(9), p = tough(hero(w, 'guardian', level)); cloth(w, 36, 32, true); FOES.forEach((id, i) => foe(w, id, 34 + i * 2, 33)); for (let i = 0; i < 40 * 60; i++) { drive(w, p, { seed: 9 }); w.step(); w.drain(); } return w; }, snap = (w: World) => [w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]), covers(w).map((i) => i.state)], w = go(); expect(snap(w)).toEqual(snap(go())); for (const a of w.state.actors) if (a.team === 'foes') { const { fx: _fx, ...mem } = a.mem; expect(() => JSON.stringify(mem)).not.toThrow(); }
  });
});
