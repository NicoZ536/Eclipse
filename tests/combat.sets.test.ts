/** Jeder Bonus der zehn Sets mit eigenem Fundort tut genau, was sein Text sagt. Messwerte: `BALANCE=1 npx vitest run tests/combat.sets.test.ts -t Rahmen` */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import { SETS } from '../src/data/legendaries';
import { rollDrops, updatePickups } from '../src/sim/loot';
import { Abilities, Classes, Effects } from '../src/sim/registry';
import { dodgeOf } from '../src/sim/combat/actions';
import { spiritsOf } from '../src/sim/combat/kit';
import { buddy, cast, foe, has, run } from './combat.kit';
import { about, block, factor, hit, kill, mean, parry, power, put, release, stage, strike, walk, weigh, type Scene } from './combat.relics.kit';

const NEW = SETS.slice(SETS.findIndex((s) => s.id === 'white_trail')), BONUSES = NEW.flatMap((s) => s.bonuses.map((b) => ({ ...b, set: s.name })));
const val = (id: string) => BONUSES.find((b) => b.effect.id === id)!.effect.value, part = (id: string) => val(id) / 100;
const worn = (id: string | null, cls?: ClassId) => stage(id ? [{ id, value: val(id) }] : [], cls);
/** Verhältnis eines Werts mit und ohne Bonus */
const ratio = (id: string, f: (s: Scene) => number, cls?: ClassId) => f(worn(id, cls)) / f(worn(null, cls));
const HEAVY = 'sword_shield_h', LAST = 'sword_shield_l3';
const swing = (s: Scene, t: Actor, k: number, o = {}) => { for (let i = 0; i < k; i++) { hit(s, t, { amount: 0.001, ...o }); run(s.w, 1 / 60); } };

const proofs: Record<string, () => void> = {
  set_white_trail_2: () => { expect(ratio('set_white_trail_2', (s) => s.p.stats.moveSpeed)).toBeCloseTo(1.08); expect(ratio('set_white_trail_2', (s) => dodgeOf(s.p).stamina)).toBeCloseTo(0.8); },
  set_white_trail_4: () => {
    const s = worn('set_white_trail_4'), t = foe(s.w, s.p, 2), near = foe(s.w, s.p, 5), far = foe(s.w, s.p, 7), at = () => { put(s, t, 2); put(s, near, 5); put(s, far, 7.5); }; walk(s, 1.2, BTN.sprint); run(s.w, 0.3); at(); hit(s, t); expect(power(s, near)).toBe(0); expect(has(s.p, 'haste')).toBe(false);
    walk(s, 1.7, BTN.sprint); run(s.w, 6); at(); hit(s, t, { amount: 0.001 }); about(power(s, near), part('set_white_trail_4')); expect(power(s, far)).toBe(0); expect(s.p.statuses.find((x) => x.id === 'haste')!.dur).toBeCloseTo(3); const once = power(s, near); hit(s, t); expect(power(s, near)).toBe(once);
  },
  set_kings_gate_2: () => { const s = worn('set_kings_gate_2'), n = worn(null), b = { armor: 100 } as typeof s.p.stats; Effects.get('set_kings_gate_2').stats!(b, val('set_kings_gate_2')); expect(b.armor).toBeCloseTo(115); expect(s.p.maxPoise / n.p.maxPoise).toBeCloseTo(1.2); },
  set_kings_gate_4: () => {
    const s = worn('set_kings_gate_4'), t = foe(s.w, s.p, 2), take = () => mean(150, () => { s.p.hp = s.p.stats.maxHp; return strike(s, t, 10); }); about(take(), 10, 0.02); block(s, t); about(take(), 9.7, 0.02); parry(s, t); about(take(), 9.4, 0.02); for (let i = 0; i < 5; i++) block(s, t); about(take(), 8.5, 0.02);
    const go = (stones: number) => (x: Scene) => mean(12, () => { const e = foe(x.w, x.p, 1.6); for (let i = 0; i < stones; i++) block(x, e); x.p.hp = x.p.stats.maxHp; put(x, e, 1.6); cast(x.w, x.p, HEAVY, e, 1); const d = power(x, e); e.dead = true; return d; }); about(ratio('set_kings_gate_4', go(2)), 1 + 2 * part('set_kings_gate_4'), 0.05); about(ratio('set_kings_gate_4', go(0)), 1, 0.05);
    release(s); cast(s.w, s.p, LAST, t, 1); expect(s.p.mem.setStones).toBe(5); put(s, t, 1.6); cast(s.w, s.p, HEAVY, t, 1); expect(s.p.mem.setStones).toBe(0); about(take(), 10, 0.02);
  },
  set_drowned_prayers_2: () => { expect(ratio('set_drowned_prayers_2', (s) => s.p.stats.maxEnergy)).toBeCloseTo(1.12); expect(ratio('set_drowned_prayers_2', (s) => s.p.stats.healPower)).toBeCloseTo(1.12); },
  set_drowned_prayers_4: () => {
    const id = 'set_drowned_prayers_4'; for (const cls of CLASS_IDS) { // jede Waffe trocken; Fähigkeiten mit direktem Treffer durchnässen
      const d = Classes.get(cls); let wet = 0; for (const wp of d.weapons) for (const a of [wp.light, wp.heavy]) { const s = stage([{ id, value: 18 }], cls, wp.type), t = foe(s.w, s.p, 1.8); cast(s.w, s.p, a, t, 1); expect(power(s, t), a).toBeGreaterThan(0); expect(has(t, 'wet'), a).toBe(false); }
      for (const a of d.startAbilities) { const s = worn(id, cls), t = foe(s.w, s.p, 1.8); cast(s.w, s.p, a, t, 1.2); if (has(t, 'wet')) wet++; } expect(wet, cls).toBeGreaterThan(0);
    }
    const s = worn(id), t = foe(s.w, s.p, 2), f = () => mean(150, () => hit(s, t, { tags: ['light'] })); about(f(), 1, 0.02); s.w.status(t, 'wet', 5); about(f(), 1 + part(id), 0.02);
  },
  set_ash_chain_2: () => { const s = worn('set_ash_chain_2'), n = worn(null); for (const e of ['physical', 'fire'] as const) expect(s.p.stats.elem[e] - n.p.stats.elem[e]).toBeCloseTo(0.08); expect(s.p.stats.elem.ice).toBe(n.p.stats.elem.ice); },
  set_ash_chain_4: () => { const s = worn('set_ash_chain_4'), t = foe(s.w, s.p, 2), o = foe(s.w, s.p, 0, 5.5), far = foe(s.w, s.p, 0, -8); o.maxPoise = o.poise = 100; swing(s, t, 11); expect(power(s, o)).toBe(0); swing(s, t, 1); about(power(s, o), part('set_ash_chain_4')); run(s.w, 1); expect(Math.abs(o.z - s.p.z)).toBeLessThan(2.6); expect(power(s, far)).toBe(0); swing(s, t, 11); about(power(s, o), part('set_ash_chain_4')); swing(s, t, 1); about(power(s, o), 2 * part('set_ash_chain_4')); },
  set_half_dark_2: () => { const s = worn('set_half_dark_2').p.setup!, n = worn(null), b = structuredClone(s.stats); Effects.get('set_half_dark_2').stats!(b, 5); expect(b.critChance - s.stats.critChance).toBeCloseTo(0.05); expect(b.elem.shadow - s.stats.elem.shadow).toBeCloseTo(0.1); expect(n.p.stats.elem.shadow).toBe(s.stats.elem.shadow); },
  set_half_dark_4: () => { const s = worn('set_half_dark_4'), t = foe(s.w, s.p, 2), v = part('set_half_dark_4'), f = () => factor(s, 'set_half_dark_4', t, 100 * v), crit = (n: number) => { s.p.stats.critChance = 1; swing(s, t, n, { canCrit: true }); s.p.stats.critChance = 0; }; crit(4); swing(s, t, 5); expect(f()).toBe(1); crit(1); expect(f()).toBeCloseTo(1 + v); about(mean(100, () => hit(s, t)), 1 + v, 0.02); expect(has(s.p, 'haste')).toBe(true); run(s.w, 4.8); expect(f()).toBeCloseTo(1 + v); run(s.w, 0.3); expect(f()).toBe(1); expect(has(s.p, 'haste')).toBe(false); crit(4); expect(f()).toBe(1); },
  set_gravediggers_2: () => { expect(ratio('set_gravediggers_2', (s) => s.p.stats.maxHp)).toBeCloseTo(1.06); const s = worn('set_gravediggers_2').p.setup!.stats, b = structuredClone(s); Effects.get('set_gravediggers_2').stats!(b, 2); expect(b.lifesteal - s.lifesteal).toBeCloseTo(0.02); },
  set_gravediggers_4: () => { const s = worn('set_gravediggers_4'), n = worn(null), full = n.w.spawnSummon('lost_soul', n.p, n.p.x, n.p.z).stats.power, die = (k: number) => { for (let i = 0; i < k; i++) kill(s, foe(s.w, s.p, 2)); }; die(4); expect(spiritsOf(s.w, s.p)).toHaveLength(0); die(1); const l = spiritsOf(s.w, s.p); expect(l).toHaveLength(2); for (const x of l) { expect(x.defId).toBe('lost_soul'); expect(x.stats.power).toBeCloseTo(full * part('set_gravediggers_4')); } run(s.w, 11.8); expect(spiritsOf(s.w, s.p)).toHaveLength(2); run(s.w, 0.4); expect(spiritsOf(s.w, s.p)).toHaveLength(0); die(25); run(s.w, 0.1); expect(spiritsOf(s.w, s.p)).toHaveLength(6); },
  set_endless_road_2: () => {
    about(ratio('set_endless_road_2', (s) => { let n = 0; for (let i = 0; i < 60; i++) { s.w.state.pickups.length = 0; rollDrops(s.w, 'test_foe', s.p.x, s.p.z, 'boss', 10); n += s.w.state.pickups.filter((k) => k.resource === 'gold').reduce((a, k) => a + k.amount, 0); } return n; }), 1.12, 0.04);
    const reach = (id: string | null) => { const s = worn(id); let r = 0; for (let d = 1; d < 12; d += 0.1) { s.w.state.pickups.length = 0; s.w.spawnPickup({ kind: 'resource', resource: 'gold', amount: 1, ownerId: s.p.id, x: s.p.x + d, z: s.p.z }); const k = s.w.state.pickups[0]!, from = k.x; k.t = 5; updatePickups(s.w, 1 / 60); if (!s.w.state.pickups.length || k.x < from) r = d; } return r; }; about(reach('set_endless_road_2') / reach(null), 1.4, 0.05);
  },
  set_endless_road_4: () => { const s = worn('set_endless_road_4'), t = foe(s.w, s.p, 2), f = () => factor(s, 'set_endless_road_4', t, 15); walk(s, 4); const m = s.p.mem.setRoad as number; about(m, 4 * s.p.stats.moveSpeed, 0.08); expect(f()).toBe(1); s.p.mem.setRoad = 60; expect(f()).toBeCloseTo(1.01); s.p.mem.setRoad = 60 * 7.5; expect(f()).toBeCloseTo(1.07); s.p.mem.setRoad = 1e5; expect(f()).toBeCloseTo(1.15); s.w.state.run.phase = 'hub'; s.p.px -= 0.5; Effects.get('set_endless_road_4').onTick!({ w: s.w, a: s.p, value: 15 }, 1 / 60); expect(s.p.mem.setRoad).toBe(1e5); },
  set_back_to_back_2: () => { expect(ratio('set_back_to_back_2', (s) => s.p.stats.maxHp)).toBeCloseTo(1.08); const s = worn('set_back_to_back_2'), n = worn(null); expect(s.p.stats.resist - n.p.stats.resist).toBeCloseTo(0.08); },
  set_back_to_back_4: () => {
    const id = 'set_back_to_back_4', less = 1 - part(id), take = (s: Scene, to: Actor) => mean(150, () => { to.hp = to.stats.maxHp; return strike(s, null, 10, to); }), go = (both: boolean, dx: number) => { const s = worn(id), b = buddy(s.w, 'shade', dx); b.stats.armor = 0; if (both) { b.setup!.effects = [{ id, value: 14 }]; b.mem.fx = undefined; } run(s.w, 0.1); return [take(s, s.p), take(s, b)]; };
    for (const v of [...go(false, -5), ...go(true, -5)]) about(v, 10 * less, 0.02); for (const v of go(false, -7)) about(v, 10, 0.02);
    const ult = (x: string | null) => { const s = worn(x), t = foe(s.w, s.p, 2); s.w.status(t, 'freeze', 5, { src: s.p }); s.p.ult = 0; hit(s, t, { heavy: true, amount: 0.001 }); return s.p.ult; }; expect(ult(id) - ult(null)).toBeCloseTo(3, 1);
  },
  set_sledge_ride_2: () => { expect(ratio('set_sledge_ride_2', (s) => s.p.stats.maxHp)).toBeCloseTo(1.08); const s = worn('set_sledge_ride_2'), n = worn(null); expect(s.p.stats.elem.ice - n.p.stats.elem.ice).toBeCloseTo(0.1); },
  set_sledge_ride_4: () => {
    const id = 'set_sledge_ride_4', s = worn(id), max = s.p.stats.maxHp; run(s.w, 1); expect(s.w.state.zones).toHaveLength(0); const t = foe(s.w, s.p, 5), f = () => factor(s, id, t, val(id)); s.p.hp = max * 0.5; run(s.w, 0.6); expect(s.w.state.zones.map((z) => [z.look, z.tags])).toEqual([['linn_lantern', ['warmth']]]); expect(f()).toBeCloseTo(1 + part(id)); run(s.w, 4.4); expect(s.p.hp / max).toBeCloseTo(0.55, 2);
    s.p.x = s.p.px -= 4.5; const was = s.p.hp; expect(f()).toBe(1); run(s.w, 1.5); expect(s.p.hp).toBe(was); s.p.x = s.p.px += 4.5; expect(f()).toBeGreaterThan(1); run(s.w, 2.5); expect(s.w.state.zones).toHaveLength(0); expect(f()).toBe(1); run(s.w, 3.8); expect(s.w.state.zones).toHaveLength(1);
  },
  set_lampwrights_2: () => { const s = worn('set_lampwrights_2').p.setup!.stats, b = structuredClone(s); Effects.get('set_lampwrights_2').stats!(b, 6); expect(b.critChance - s.critChance).toBeCloseTo(0.06); expect(b.elem.fire - s.elem.fire).toBeCloseTo(0.1); },
  set_lampwrights_4: () => {
    const id = 'set_lampwrights_4', s = worn(id), calm = run(s.w, 1).filter((e) => e.type === 'fx' && e.fx === 'mirror_flash').length, t = foe(s.w, s.p, 4), row = foe(s.w, s.p, 9), side = foe(s.w, s.p, 6, 3), far = foe(s.w, s.p, 12); expect(calm).toBe(0); // ohne Kampf bleiben die Spiegel dunkel
    for (const x of [t, row, side, far]) x.mem.alert = true; run(s.w, 0.5); for (const x of [t, row]) { about(power(s, x), part(id)); expect(has(x, 'dazzled')).toBe(true); } expect(power(s, side)).toBe(0); expect(power(s, far)).toBe(0);
    const once = power(s, t); put(s, t, 4); run(s.w, 7.5); expect(power(s, t)).toBe(once); put(s, t, 4); run(s.w, 0.7); about(power(s, t), 2 * part(id));
  },
  set_summer_garden_2: () => { expect(ratio('set_summer_garden_2', (s) => s.p.stats.maxHp)).toBeCloseTo(1.08); const b = { maxHp: 100, armor: 100 } as ReturnType<typeof worn>['p']['stats']; Effects.get('set_summer_garden_2').stats!(b, val('set_summer_garden_2')); expect(b.armor).toBeCloseTo(108); },
  set_summer_garden_4: () => {
    const id = 'set_summer_garden_4', s = worn(id), max = s.p.stats.maxHp, t = foe(s.w, s.p, 5), f = () => factor(s, id, t, val(id)), apples = () => s.w.state.zones.filter((z) => z.look === 'windfall'); t.mem.alert = false; run(s.w, 1); expect(apples()).toHaveLength(0); t.mem.alert = true; s.p.hp = max * 0.5; run(s.w, 1); expect(apples()).toHaveLength(1); expect(f()).toBe(1);
    const a = apples()[0]!, d = Math.hypot(a.x - s.p.x, a.z - s.p.z), home = { x: s.p.x, z: s.p.z }; expect(d).toBeGreaterThan(1.5); expect(d).toBeLessThan(5.5); s.p.x = s.p.px = a.x; s.p.z = s.p.pz = a.z; run(s.w, 0.1); expect(s.p.hp / max).toBeCloseTo(0.56, 2); expect(f()).toBeCloseTo(1 + part(id)); expect(apples()).toHaveLength(0); s.p.x = s.p.px = home.x; s.p.z = s.p.pz = home.z; run(s.w, 6.7); expect(f()).toBeGreaterThan(1); run(s.w, 0.4); expect(f()).toBe(1);
    run(s.w, 2.6); expect(apples()).toHaveLength(1); run(s.w, 8.2); expect(apples()).toHaveLength(0); expect(s.p.hp / max).toBeCloseTo(0.56, 2);
  },
};

it('deckt jeden Bonus ab', () => { expect(NEW).toHaveLength(11); expect(Object.keys(proofs).sort()).toEqual(BONUSES.map((b) => b.effect.id).sort()); for (const b of BONUSES) expect(Object.keys(Effects.get(b.effect.id)).length, b.effect.id).toBeGreaterThan(1); expect(Abilities.find(HEAVY)).toBeTruthy(); });
describe('Wirkung in der Simulation', () => { for (const b of BONUSES) it(`${b.set} ${b.count} (${b.effect.id})`, () => proofs[b.effect.id]!()); });

it('bleibt jedes volle Set im Rahmen', () => {
  const full = !!process.env.BALANCE;
  for (const s of NEW) {
    if (!full && !['ash_chain', 'half_dark', 'kings_gate'].includes(s.id)) continue;
    const g = weigh(CLASS_IDS, s.bonuses.map((b) => b.effect), [], full ? 6 : 2); if (full) process.stdout.write(`BAL ${s.id.padEnd(20)} Schaden ${g.damage.toFixed(1).padStart(6)} % Zähigkeit ${g.toughness.toFixed(1).padStart(6)} %\n`); expect(g.damage, s.id).toBeLessThan(35); expect(g.toughness, s.id).toBeLessThan(35); if (!full) expect(Math.max(g.damage, g.toughness), s.id).toBeGreaterThan(5);
  }
}, 120_000);
