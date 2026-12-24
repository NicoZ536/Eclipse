/** Jedes Einzelstück der Erweiterung tut genau, was sein Text sagt. Messwerte ausgeben: `BALANCE=1 npx vitest run tests/combat.relics.test.ts -t Rahmen` */
import { describe, expect, it } from 'vitest';
import type { Actor, EffectRef } from '../src/contracts/sim';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { SETS } from '../src/data/legendaries';
import { Abilities, Classes, Effects } from '../src/sim/registry';
import { dodgeOf, energyOf } from '../src/sim/combat/actions';
import { grantShield } from '../src/sim/combat/kit';
import { buddy, cast, foe, has, input, run } from './combat.kit';
import { about, block, dodge, factor, fx, guard, hit, kill, marathon, mean, parry, power, put, release, stage, strike, walk, weigh, type Scene } from './combat.relics.kit';

/** Einzelstücke der Unterstadt prüft combat.finds.under.test.ts */ const UNDER = ['lg_felt_soles', 'lg_crier_hat', 'lg_key_ring'], RELICS = LEGENDARIES.slice(LEGENDARIES.findIndex((l) => l.id === 'lg_oak_oath')).filter((l) => !UNDER.includes(l.id));
const spec = (id: string) => LEGENDARIES.find((l) => l.id === id)!;
const val = (id: string) => spec(id).value, part = (id: string) => val(id) / 100;
const gear = (id: string | null, cls?: ClassId) => stage(id ? [{ id, value: val(id) }] : [], cls ?? (id ? spec(id).classes?.[0] : undefined));
const ultOf = (c: ClassId) => Classes.get(c).ultimate, skillOf = (c: ClassId) => Classes.get(c).startAbilities;
/** Schwerer Angriff des Wächters */
const HEAVY = 'sword_shield_h', LAST = 'sword_shield_l3', FIRST = 'sword_shield_l1';
/** Schaden eines gewirkten Angriffs mit und ohne Stück im Verhältnis */
const versus = (id: string, f: (s: Scene) => number, cls?: ClassId) => f(gear(id, cls)) / f(gear(null, cls ?? spec(id).classes?.[0]));

const proofs: Record<string, () => void> = {
  // ---------------------------------------------------------- Waffen
  lg_oak_oath: () => {
    const s = gear('lg_oak_oath'), t = foe(s.w, s.p, 2), far = foe(s.w, s.p, 4.5); strike(s, t, 5); expect(power(s, t)).toBe(0);
    guard(s, t, 0.6); strike(s, t, 5); about(power(s, t), part('lg_oak_oath')); expect(t.statuses.find((x) => x.id === 'root')!.dur).toBeCloseTo(1); expect(power(s, far)).toBe(0);
    const once = power(s, t); strike(s, t, 5); run(s.w, 3.8); s.p.stamina = 100; strike(s, t, 5); expect(power(s, t)).toBe(once); run(s.w, 0.3); strike(s, t, 5); expect(power(s, t)).toBeGreaterThan(once);
  },
  lg_death_knell: () => {
    const s = gear('lg_death_knell'), t = foe(s.w, s.p, 2), side = foe(s.w, s.p, -5), far = foe(s.w, s.p, -7.5);
    for (let i = 0; i < 2; i++) cast(s.w, s.p, HEAVY, t, 1); cast(s.w, s.p, HEAVY, { x: s.p.x, z: s.p.z + 9 }, 1); cast(s.w, s.p, FIRST, t, 1); expect(power(s, side)).toBe(0);
    put(s, t, 2); cast(s.w, s.p, HEAVY, t, 1); about(power(s, side), part('lg_death_knell')); expect(has(side, 'slow')).toBe(true); expect(power(s, far)).toBe(0);
  },
  lg_horizon: () => {
    const s = gear('lg_horizon'), row = [6.4, 8, 9.6].map((x) => foe(s.w, s.p, x)), side = foe(s.w, s.p, 5, 4); cast(s.w, s.p, FIRST, row[0]!, 1.2); for (const t of row) expect(power(s, t)).toBe(0);
    s.p.facing = Math.PI / 2; cast(s.w, s.p, LAST, row[2]!, 1.5); for (const t of row) about(power(s, t), part('lg_horizon')); expect(power(s, side)).toBe(0);
  },
  lg_anvil_song: () => {
    const go = (wait: number) => (s: Scene) => mean(12, () => { const t = foe(s.w, s.p, 1.6); walk(s, 0.3); s.p.vx = 5; s.w.step(); s.p.vx = s.p.vz = 0; run(s.w, wait); put(s, t, 1.6); cast(s.w, s.p, HEAVY, t, 1); const d = power(s, t); t.dead = true; return d; });
    about(versus('lg_anvil_song', go(0.8)), 1 + part('lg_anvil_song'), 0.05); about(versus('lg_anvil_song', go(0.3)), 1, 0.05);
    about(versus('lg_anvil_song', (s) => { const t = foe(s.w, s.p, 1.6); run(s.w, 1); return mean(12, () => { const d = power(s, t); put(s, t, 1.6); cast(s.w, s.p, FIRST, t, 1); return power(s, t) - d; }); }), 1, 0.05);
  },
  lg_long_debt: () => {
    const go = (lost: number) => (s: Scene) => mean(12, () => { const t = foe(s.w, s.p, 1.6); s.p.hp = s.p.stats.maxHp; strike(s, t, s.p.stats.maxHp * lost); cast(s.w, s.p, HEAVY, t, 1); const d = power(s, t); t.dead = true; return d; });
    about(versus('lg_long_debt', go(0.5)), 1 + part('lg_long_debt'), 0.05); about(versus('lg_long_debt', go(0.075)), 1 + part('lg_long_debt') / 2, 0.06); about(versus('lg_long_debt', go(0)), 1, 0.05);
    const s = gear('lg_long_debt'), t = foe(s.w, s.p, 1.6); strike(s, t, 50); cast(s.w, s.p, HEAVY, t, 1); expect(s.p.mem.lgDebt).toBe(0);
  },
  lg_needle_thread: () => {
    const s = gear('lg_needle_thread'), t = foe(s.w, s.p, 2), o = foe(s.w, s.p, 3), n = (x: Actor, k: number) => { for (let i = 0; i < k; i++) { hit(s, x, { amount: 0.001 }); run(s.w, 1 / 60); } };
    n(t, 4); n(o, 1); n(t, 4); expect(power(s, t)).toBeLessThan(0.05); expect(has(t, 'bleed')).toBe(false); n(t, 1); about(power(s, t), part('lg_needle_thread'), 0.1); expect(has(t, 'bleed')).toBe(true);
    const q = gear('lg_needle_thread'), a = foe(q.w, q.p, 2), b = foe(q.w, q.p, 3); for (let i = 0; i < 5; i++) { for (const x of i % 2 ? [a, b] : [b, a]) hit(q, x, { amount: 0.001 }); run(q.w, 1 / 60); } expect(Number(has(a, 'bleed')) + Number(has(b, 'bleed'))).toBe(1); // ein Schwung durch beide zählt je Ziel fort
  },
  lg_last_word: () => {
    const s = gear('lg_last_word'), at = (f: number, set: (t: Actor) => void = () => {}) => { const t = foe(s.w, s.p, 2); set(t); t.hp = t.stats.maxHp * f; hit(s, t, { amount: 0.001 }); return t.dead; }, v = part('lg_last_word');
    expect(at(v - 0.01)).toBe(true); expect(at(v + 0.01)).toBe(false); s.p.cooldowns.probe = 10; expect(at(v - 0.01)).toBe(true); expect(s.p.cooldowns.probe).toBeCloseTo(9); expect(at(v - 0.05, (t) => { t.elite = ['swift']; })).toBe(false); expect(at(v - 0.05, (t) => { t.boss = { id: 'ash_tyrant', phase: 1, phases: 1, transition: 0 }; })).toBe(false); expect(s.w.lootOf(s.p.id).kills).toBe(2); const big = foe(s.w, s.p, 2); big.elite = ['swift']; expect(factor(s, 'lg_last_word', big, val('lg_last_word'))).toBe(1); big.hp = big.stats.maxHp * (v - 0.02); expect(factor(s, 'lg_last_word', big, val('lg_last_word'))).toBe(1.4);
    const t = foe(s.w, s.p, 2, 0, s.p.stats.power * 10); t.hp = t.stats.maxHp * (v + 0.02); hit(s, t, { amount: 0.5 }); expect(t.dead).toBe(false); // vor dem Treffer noch darüber
  },
  lg_second_moon: () => {
    const s = gear('lg_second_moon'), t = foe(s.w, s.p, -1), far = foe(s.w, s.p, 9); dodge(s, 0.5); put(s, t, 1.5); const was = power(s, t); run(s.w, 2); about(power(s, t) - was, 4 * part('lg_second_moon'), 0.05); expect(power(s, far)).toBe(0); run(s.w, 2.2); const end = power(s, t); run(s.w, 1); expect(power(s, t)).toBe(end); expect(s.w.state.zones).toHaveLength(0);
    const q = gear('lg_second_moon'), e = foe(q.w, q.p, 1); dodge(q, 0.6); dodge(q, 0.6, 1); put(q, e, 1); const d = power(q, e); run(q.w, 1); about(power(q, e) - d, 2 * part('lg_second_moon'), 0.07); // zwei Rollen, ein Takt
  },
  lg_kindled_crown: () => {
    const s = gear('lg_kindled_crown'), id = skillOf('arcanist')[0], cd = () => s.p.cooldowns.probe!; cast(s.w, s.p, FIRST.replace('sword_shield', 'staff'), foe(s.w, s.p, 5), 0.5); expect(s.w.state.zones).toHaveLength(0);
    cast(s.w, s.p, id, foe(s.w, s.p, 5), 0.1); s.p.cooldowns.probe = 50; run(s.w, 2); expect(50 - cd()).toBeCloseTo(2 * (1 + part('lg_kindled_crown')), 1);
    s.p.x = s.p.px += 4; const from = cd(); run(s.w, 1); expect(from - cd()).toBeCloseTo(1, 1); s.p.x = s.p.px -= 4; run(s.w, 2.5); const late = cd(); run(s.w, 1); expect(late - cd()).toBeCloseTo(1, 1);
  },
  lg_flood_staff: () => { const s = gear('lg_flood_staff'), t = foe(s.w, s.p, 4), near = foe(s.w, s.p, 7), far = foe(s.w, s.p, 9); for (let i = 0; i < 7; i++) { hit(s, t, { amount: 0.001 }); run(s.w, 1 / 60); } expect(power(s, near)).toBe(0); hit(s, t, { amount: 0.001 }); about(power(s, near), part('lg_flood_staff')); expect(has(near, 'wet')).toBe(true); expect(power(s, far)).toBe(0); },
  lg_clockwork: () => {
    const s = gear('lg_clockwork'), id = skillOf('arcanist')[0], cost = energyOf(s.p, Abilities.get(id)), t = foe(s.w, s.p, 5), left = () => { cast(s.w, s.p, id, t, 1); return s.p.stats.maxEnergy - s.p.energy; }; expect(cost).toBeGreaterThan(0);
    s.p.setup!.classId = 'shade'; s.p.mem.fx = undefined; /* ohne die Energie der Resonanz */ about(left(), cost, 0.001); about(left(), cost, 0.001); const full = s.p.cooldowns[id]!; about(left(), cost * (1 - part('lg_clockwork')), 0.001); expect(s.p.cooldowns[id]!).toBeLessThan(full * 0.6); about(left(), cost, 0.001);
  },
  lg_hollow_star: () => {
    const s = gear('lg_hollow_star'), t = foe(s.w, s.p, 4), near = foe(s.w, s.p, 6), far = foe(s.w, s.p, 8.5); let sum = 0; for (let i = 0; i < 5; i++) { sum += hit(s, t, { amount: 3 }); run(s.w, 0.5); } hit(s, near, { amount: 0.001 }); const was = power(s, near); expect(was).toBeLessThan(0.01); run(s.w, 0.4); expect(power(s, near)).toBe(was);
    run(s.w, 0.2); about(power(s, near) - was, sum * part('lg_hollow_star')); expect(power(s, far)).toBe(0); expect(s.p.mem.lgStar).toBeUndefined();
  },
  lg_ferryman: () => {
    const s = gear('lg_ferryman'), t = foe(s.w, s.p, 5), far = foe(s.w, s.p, 8), v = part('lg_ferryman'); s.p.hp = 20; s.w.heal(s.p, s.p, 5); about(power(s, t), v); expect(power(s, far)).toBe(0); s.w.heal(s.p, s.p, 5); about(power(s, t), v); run(s.w, 1.05); s.w.heal(s.p, s.p, 5); about(power(s, t), 2 * v);
    const q = gear('lg_ferryman'), out = foe(q.w, q.p, 10.5); q.p.hp = 20; q.w.heal(q.p, q.p, 5); expect(power(q, out)).toBe(0);
  },
  lg_ancestor_drum: () => { const s = gear('lg_ancestor_drum'), t = foe(s.w, s.p, 6), far = foe(s.w, s.p, 11), g = s.w.spawnSummon('lost_soul', s.p, s.p.x + 5, s.p.z); g.stats.moveSpeed = 0; g.stats.power = 0; run(s.w, 0.5); expect(power(s, t)).toBe(0); g.x = g.px = s.p.x + 5; g.mem.life = 0; run(s.w, 0.1); about(power(s, t), part('lg_ancestor_drum')); run(s.w, 1); about(power(s, t), part('lg_ancestor_drum')); expect(power(s, far)).toBe(0); },
  lg_unwritten_name: () => { const s = gear('lg_unwritten_name'), t = foe(s.w, s.p, 7), far = foe(s.w, s.p, 10); for (let i = 0; i < 7; i++) kill(s, foe(s.w, s.p, 2)); expect(power(s, t)).toBe(0); kill(s, foe(s.w, s.p, 2)); about(power(s, t), part('lg_unwritten_name')); expect(power(s, far)).toBe(0); for (let i = 0; i < 7; i++) kill(s, foe(s.w, s.p, 2)); about(power(s, t), part('lg_unwritten_name')); },
  // ---------------------------------------------------------- Nebenhände
  lg_half_gate: () => {
    const take = (id: string | null, dx: number, up: boolean) => { const s = gear(id, 'guardian'), b = buddy(s.w, 'shade', dx), t = foe(s.w, s.p, 2); if (up) guard(s, t, 0.4); else run(s.w, 0.4); s.p.stamina = 100; return mean(150, () => { b.hp = b.stats.maxHp; return strike(s, t, 10, b); }); };
    about(take('lg_half_gate', -4, true) / take(null, -4, true), 1 - part('lg_half_gate'), 0.03); about(take('lg_half_gate', -4, false) / take(null, -4, false), 1, 0.03); about(take('lg_half_gate', -8, true) / take(null, -8, true), 1, 0.03);
    const s = gear('lg_half_gate'), b = buddy(s.w, 'shade', -3), t = foe(s.w, s.p, 2); guard(s, t, 0.4); release(s, 0.3); b.hp = b.stats.maxHp; about(mean(100, () => { b.hp = b.stats.maxHp; return strike(s, t, 10, b); }), strikeOf(b), 0.03);
  },
  lg_living_bark: () => { const s = gear('lg_living_bark'), full = s.p.stats.maxHp * part('lg_living_bark'); run(s.w, 2.5); expect(s.p.shield).toBeGreaterThan(full * 0.3); expect(s.p.shield).toBeLessThan(full * 0.7); run(s.w, 6); expect(s.p.shield).toBeCloseTo(full, 3); walk(s, 4); expect(s.p.shield).toBe(0); s.w.state.run.phase = 'hub'; s.w.state.time += 9; Effects.get('lg_living_bark').onTick!({ w: s.w, a: s.p, value: 20 }, 1); expect(s.p.shield).toBe(0); },
  lg_smoke_mirror: () => {
    const go = (late: number) => { const s = gear('lg_smoke_mirror'), t = foe(s.w, s.p, 1.8); dodge(s, late); strike(s, t, 5); return { s, t }; }, a = go(0.05); expect(has(a.s.p, 'invisible')).toBe(true); run(a.s.w, 1.6); expect(has(a.s.p, 'invisible')).toBe(false);
    const b = go(0.22); expect(has(b.s.p, 'invisible')).toBe(false); const blow = (o: typeof a) => { run(o.s.w, 1.6); put(o.s, o.t, 1.4); const was = power(o.s, o.t); cast(o.s.w, o.s.p, 'daggers_l1', o.t, 0.6); return power(o.s, o.t) - was; }; const first = blow(a); about(first / blow(b), 1 + part('lg_smoke_mirror'), 0.13); about(first / blow(a), 1 + part('lg_smoke_mirror'), 0.13);
  },
  lg_venom_ledger: () => { const s = gear('lg_venom_ledger'), a = foe(s.w, s.p, 3), b = foe(s.w, s.p, 6), t = foe(s.w, s.p, 7.5); kill(s, a); run(s.w, 1); expect(power(s, t)).toBe(0); s.w.status(b, 'poison', 5, { src: s.p }); kill(s, b); s.w.drain(); const own = run(s.w, 5).filter((e) => e.type === 'hit' && e.dstId === t.id && !e.dot); expect(own).toHaveLength(8); about(own.reduce((n, e) => n + (e as { amount: number }).amount, 0) / 8 / s.p.stats.power, part('lg_venom_ledger'), 0.25); expect(has(t, 'poison')).toBe(true); expect(s.w.state.zones).toHaveLength(0); },
  lg_borrowed_hour: () => { const s = gear('lg_borrowed_hour'), id = ultOf('arcanist'); cast(s.w, s.p, id, foe(s.w, s.p, 4), 0.01); while (s.p.action?.phase === 'windup') s.w.step(); run(s.w, 0.05); s.p.cooldowns.probe = 50; s.p.cooldowns[id] = 50; run(s.w, 2); expect(50 - s.p.cooldowns.probe!).toBeCloseTo(2 * (1 + part('lg_borrowed_hour')), 1); expect(50 - s.p.cooldowns[id]!).toBeCloseTo(2, 1); run(s.w, 4.2); const from = s.p.cooldowns.probe!; run(s.w, 1); expect(from - s.p.cooldowns.probe!).toBeCloseTo(1, 1); },
  lg_name_lantern: () => { const s = gear('lg_name_lantern'), b = buddy(s.w, 'shade', -10), v = part('lg_name_lantern'), f = () => b.hp / b.stats.maxHp; b.stats.hpRegen = 0; b.hp = b.stats.maxHp * 0.36; run(s.w, 0.1); expect(f()).toBeCloseTo(0.36); b.hp = b.stats.maxHp * 0.3; run(s.w, 0.1); expect(f()).toBeCloseTo(0.3 + v); b.hp = b.stats.maxHp * 0.3; run(s.w, 19.5); expect(f()).toBeCloseTo(0.3); run(s.w, 0.6); expect(f()).toBeCloseTo(0.3 + v); const q = gear('lg_name_lantern'), c = buddy(q.w, 'shade', -13.5); c.stats.hpRegen = 0; c.hp = c.stats.maxHp * 0.2; run(q.w, 0.2); expect(c.hp / c.stats.maxHp).toBeCloseTo(0.2); },
  // ---------------------------------------------------------- Kopf
  lg_white_antlers: () => {
    const go = (sec: number, buttons: number) => (s: Scene) => mean(6, () => { walk(s, sec, buttons); const t = foe(s.w, s.p, 1.6); run(s.w, 0.3); put(s, t, 1.6); cast(s.w, s.p, FIRST, t, 0.8); const d = power(s, t); t.dead = true; return d; }), up = 1 + part('lg_white_antlers');
    about(versus('lg_white_antlers', go(1.7, BTN.sprint)), up, 0.06); about(versus('lg_white_antlers', go(1.2, BTN.sprint)), 1, 0.06); about(versus('lg_white_antlers', go(1.7, 0)), 1, 0.06);
    const s = gear('lg_white_antlers'), t = foe(s.w, s.p, 1.6); walk(s, 1.7, BTN.sprint); put(s, t, 1.6); cast(s.w, s.p, FIRST, t, 0.8); const one = power(s, t); put(s, t, 1.6); cast(s.w, s.p, FIRST, t, 0.8); about(one / (power(s, t) - one), up, 0.13);
  },
  lg_judges_hood: () => { const s = gear('lg_judges_hood'), t = foe(s.w, s.p, 2), o = foe(s.w, s.p, 3), v = val('lg_judges_hood'), f = (x: Actor) => factor(s, 'lg_judges_hood', x, v), row: number[] = []; for (let i = 0; i < 9; i++) { row.push(f(t)); hit(s, t, { amount: 0.01 }); run(s.w, 1 / 60); } expect(row[0]).toBe(1); for (let i = 1; i < 7; i++) expect(row[i]!).toBeGreaterThan(row[i - 1]!); expect(row[8]).toBeCloseTo(1 + v / 100); expect(f(o)).toBe(1); hit(s, o); expect(f(t)).toBe(1); },
  lg_flood_crown: () => { const s = gear('lg_flood_crown'), t = foe(s.w, s.p, 4), far = foe(s.w, s.p, 7), drink = () => { s.p.hp = 10; s.p.potions = 1; input(s.w, s.p.id, { buttons: BTN.potion }); run(s.w, 0.1); input(s.w, s.p.id, {}); run(s.w, 1.2); }; run(s.w, 1); expect(power(s, t)).toBe(0); drink(); about(power(s, t), part('lg_flood_crown')); expect(has(t, 'wet')).toBe(true); expect(power(s, far)).toBe(0); drink(); about(power(s, t), 2 * part('lg_flood_crown')); },
  lg_ashen_wreath: () => { const s = gear('lg_ashen_wreath'), t = foe(s.w, s.p, 2), f = (e: number, tags: string[]) => { s.p.energy = s.p.stats.maxEnergy * e; return mean(150, () => hit(s, t, { tags })); }; about(f(0, ['light']), 1 + part('lg_ashen_wreath'), 0.02); about(f(0.5, ['light']), 1 + part('lg_ashen_wreath') / 2, 0.02); about(f(1, ['light']), 1, 0.02); about(f(0.2, ['heavy']), 1, 0.02); },
  lg_open_eye: () => {
    const s = gear('lg_open_eye'), t = foe(s.w, s.p, 4), near = foe(s.w, s.p, 6), blow = () => { const d = power(s, t); s.w.damage(s.p, t, { amount: 1, element: 'physical' }); return power(s, t) - d; }; run(s.w, 0.1); about(blow(), s.p.stats.critDamage + part('lg_open_eye'), 0.08); about(power(s, near), part('lg_open_eye'));
    run(s.w, 1 / 60); about(blow(), 1); run(s.w, 7.8); about(blow(), 1); about(power(s, near), part('lg_open_eye')); run(s.w, 0.3); about(blow(), s.p.stats.critDamage + part('lg_open_eye'), 0.08);
  },
  // ---------------------------------------------------------- Brust
  lg_bramble_mail: () => { const s = gear('lg_bramble_mail'), t = foe(s.w, s.p, 2), far = foe(s.w, s.p, 7); strike(s, t); about(power(s, t), part('lg_bramble_mail')); strike(s, far); expect(power(s, far)).toBe(0); const was = power(s, t); s.w.status(s.p, 'burn', 3, { src: t }); run(s.w, 3); expect(s.p.hp).toBeLessThan(s.p.stats.maxHp); expect(power(s, t)).toBe(was); },
  lg_quiet_robe: () => { const s = gear('lg_quiet_robe'), t = foe(s.w, s.p, 2), f = () => mean(120, () => hit(s, t)), up = 1 + part('lg_quiet_robe'); about(f(), up, 0.02); strike(s, t); about(f(), 1, 0.02); run(s.w, 1.9); about(f(), 1, 0.02); run(s.w, 0.2); about(f(), up, 0.02); },
  lg_pearl_coat: () => {
    const s = gear('lg_pearl_coat'), t = foe(s.w, s.p, 2), max = s.p.stats.maxHp; s.w.status(s.p, 'burn', 1, { src: t }); run(s.w, 1.2); expect(s.p.mem.lgPearl).toBeUndefined(); s.p.hp = max * 0.5; strike(s, t, max * 0.4); expect(s.p.hp / max).toBeCloseTo(0.5 + part('lg_pearl_coat')); expect(strike(s, t, 10)).toBeGreaterThan(5); run(s.w, 11.8); expect(strike(s, t, 10)).toBeGreaterThan(5); run(s.w, 0.3); expect(strike(s, t, 10)).toBeLessThan(0);
    const q = gear('lg_pearl_coat'), e = foe(q.w, q.p, 2); block(q, e); expect(q.p.mem.lgPearl).toBeUndefined();
  },
  lg_oven_heart: () => { const s = gear('lg_oven_heart'), t = foe(s.w, s.p, 2.5), far = foe(s.w, s.p, 4.5); run(s.w, 5); about(power(s, t), 5 * part('lg_oven_heart'), 0.05); expect(power(s, far)).toBe(0); t.dead = true; s.w.drain(); expect(fx(run(s.w, 3), 'oven_heart')).toBe(0); },
  lg_mended_sky: () => { const s = gear('lg_mended_sky'), t = foe(s.w, s.p, 2), f = () => mean(120, () => hit(s, t)); about(f(), 1, 0.02); grantShield(s.w, s.p, s.p, 20); about(f(), 1 + part('lg_mended_sky'), 0.02); s.p.shield = 0; about(f(), 1, 0.02); },
  // ---------------------------------------------------------- Hände
  lg_juggler: () => { const s = gear('lg_juggler'), t = foe(s.w, s.p, 2), o = foe(s.w, s.p, 0, 7), far = foe(s.w, s.p, 0, -11), n = (k: number) => { for (let i = 0; i < k; i++) { hit(s, t, { amount: 0.001 }); run(s.w, 1 / 60); } }; n(3); run(s.w, 1); expect(power(s, o)).toBe(0); n(1); run(s.w, 1); about(power(s, o), part('lg_juggler')); expect(power(s, far)).toBe(0); expect(power(s, t)).toBeLessThan(0.01); n(3); run(s.w, 1); about(power(s, o), part('lg_juggler')); },
  lg_root_grip: () => { const s = gear('lg_root_grip'), t = foe(s.w, s.p, 1.6), f = () => mean(120, () => hit(s, t)); cast(s.w, s.p, FIRST, t, 0.6); expect(has(t, 'root')).toBe(false); about(f(), 1, 0.02); put(s, t, 1.6); let rooted = 0; const ev = cast(s.w, s.p, LAST, t, 0.01); while (!has(t, 'root') && ev.length < 1e4) { ev.push(...run(s.w, 1 / 60)); if (rooted++ > 100) break; } expect(t.statuses.find((x) => x.id === 'root')!.dur).toBeCloseTo(1); about(f(), 1 + part('lg_root_grip'), 0.02); run(s.w, 1.1); about(f(), 1, 0.02); },
  lg_slag_hands: () => { const s = gear('lg_slag_hands'), t = foe(s.w, s.p, 2), v = part('lg_slag_hands'); hit(s, t); run(s.w, 1); expect(s.w.state.zones).toHaveLength(0); const was = power(s, t); hit(s, t, { heavy: true, amount: 0.001 }); run(s.w, 1.9); hit(s, t, { heavy: true, amount: 0.001 }); expect(s.w.state.zones).toHaveLength(1); run(s.w, 1.3); about(power(s, t) - was, 6 * v, 0.05); expect(s.w.state.zones).toHaveLength(0); hit(s, t, { heavy: true }); run(s.w, 0.05); expect(s.w.state.zones).toHaveLength(1); },
  lg_borrowed_hands: () => {
    for (const [cls, chain] of [['guardian', [FIRST, 'sword_shield_l2', FIRST, 'sword_shield_l2']], ['arcanist', ['staff_l1', 'staff_l2', 'staff_l1', 'staff_l2']]] as const) {
      const go = (id: string | null) => { const s = gear(id, cls), t = foe(s.w, s.p, 1.8), out: number[] = []; cast(s.w, s.p, cls === 'guardian' ? 'warding_banner' : 'phase_step', { x: s.p.x, z: s.p.z + 1 }, 1.2); put(s, t, 1.8); for (const c of chain) { put(s, t, 1.8); const d = power(s, t); cast(s.w, s.p, c, t, 1); out.push(power(s, t) - d); } return out; }; const a = go('lg_borrowed_hands'), b = go(null); for (let i = 0; i < 4; i++) about(a[i]! / b[i]!, i < 3 ? 1 + part('lg_borrowed_hands') : 1, 0.13);
    }
  },
  // ---------------------------------------------------------- Beine und Füße
  lg_long_march: () => { const s = gear('lg_long_march'), t = foe(s.w, s.p, 2), go = (m: number) => { const from = s.p.mem.lgMarch ?? 0; while ((s.p.mem.lgMarch ?? 0) - from < m) walk(s, 1 / 60); }; go(24); put(s, t, 2); hit(s, t); expect(power(s, t)).toBeLessThan(1.1); while (s.p.mem.lgMarch < 25) walk(s, 1 / 60); const was = power(s, t); hit(s, t, { amount: 0.001 }); about(power(s, t) - was, part('lg_long_march')); const once = power(s, t); hit(s, t, { amount: 0.001 }); expect(power(s, t) - once).toBeLessThan(0.01); },
  lg_drowned_train: () => { const s = gear('lg_drowned_train'), t = foe(s.w, s.p, 1), far = foe(s.w, s.p, 5), f = (x: Actor) => mean(120, () => hit(s, x)); about(f(t), 1, 0.02); dodge(s, 0.3); expect(has(t, 'wet')).toBe(true); expect(has(far, 'wet')).toBe(false); about(f(t), 1 + part('lg_drowned_train'), 0.02); about(f(far), 1, 0.02); run(s.w, 3.4); expect(s.w.state.zones).toHaveLength(1); run(s.w, 0.5); expect(s.w.state.zones).toHaveLength(0); },
  lg_ember_apron: () => { const s = gear('lg_ember_apron'), t = foe(s.w, s.p, 4), far = foe(s.w, s.p, 7), max = s.p.stats.maxHp, v = part('lg_ember_apron'), drop = () => { s.p.hp = max * 0.65; strike(s, t, max * 0.1); }; s.p.hp = max * 0.8; strike(s, t, max * 0.1); expect(power(s, t)).toBe(0); drop(); about(power(s, t), v); expect(power(s, far)).toBe(0); drop(); run(s.w, 9.5); drop(); about(power(s, t), v); run(s.w, 0.6); drop(); about(power(s, t), 2 * v); },
  lg_hare_leap: () => { const s = gear('lg_hare_leap'), cost = dodgeOf(s.p).stamina, max = s.p.stats.maxStamina; s.p.stats.staminaRegen = 0; const paid = (wait: number) => { dodge(s, 0); const d = max - s.p.stamina; run(s.w, wait); return d; }; expect(paid(1)).toBeCloseTo(cost); expect(has(s.p, 'haste')).toBe(false); expect(paid(0.5)).toBeCloseTo(cost * (1 - part('lg_hare_leap'))); expect(has(s.p, 'haste')).toBe(true); expect(paid(1.7)).toBeCloseTo(cost); expect(paid(0.5)).toBeCloseTo(cost); },
  lg_star_steps: () => { const s = gear('lg_star_steps'), t = foe(s.w, s.p, 1.5), side = foe(s.w, s.p, 1.5, 3); dodge(s, 0.5, 1); about(power(s, t), part('lg_star_steps')); expect(t.statuses.find((x) => x.id === 'mark')!.dur).toBeCloseTo(4); expect(power(s, side)).toBe(0); run(s.w, 1); put(s, t, 0.6); run(s.w, 0.5); about(power(s, t), part('lg_star_steps')); },
  lg_gravewalker: () => { const s = gear('lg_gravewalker'), max = s.p.stats.maxHp, v = part('lg_gravewalker'), f = () => s.p.hp / max; s.p.hp = max * 0.5; for (const dz of [0, 0.5]) kill(s, foe(s.w, s.p, 1, dz)); run(s.w, 3.5); expect(f()).toBeCloseTo(0.5 + 4 * v, 3); s.p.x = s.p.px -= 5; run(s.w, 1.5); expect(f()).toBeCloseTo(0.5 + 4 * v, 3); run(s.w, 1.2); expect(s.w.state.zones).toHaveLength(0); },
  // ---------------------------------------------------------- Schmuck
  lg_empty_locket: () => { const s = gear('lg_empty_locket'), t = foe(s.w, s.p, 2), f = () => mean(120, () => hit(s, t)), up = 1 + part('lg_empty_locket'); about(f(), up, 0.02); const b = buddy(s.w, 'shade', -7); about(f(), 1, 0.02); put(s, b, -9); about(f(), up, 0.02); const c = s.w.addCompanion(s.p.id, 'c_healer', 1); put(s, c, -3); about(f(), 1, 0.02); },
  lg_frozen_tear: () => { for (const st of ['chill', 'freeze'] as const) { const s = gear('lg_frozen_tear'), a = foe(s.w, s.p, 3), b = foe(s.w, s.p, 6), t = foe(s.w, s.p, 9), far = foe(s.w, s.p, 11.5); kill(s, a); expect(power(s, b)).toBe(0); s.w.status(b, st, 5, { src: s.p }); kill(s, b); about(power(s, t), part('lg_frozen_tear')); expect(has(t, 'chill')).toBe(true); expect(power(s, far)).toBe(0); } },
  lg_tyrants_chain: () => {
    const s = gear('lg_tyrants_chain'), t = foe(s.w, s.p, 2), l = [3.5, 5, 6.5].map((x) => foe(s.w, s.p, x)); hit(s, t); s.p.stats.critChance = 1; hit(s, t, { canCrit: true }); s.p.stats.critChance = 0; for (const e of l) expect(power(s, e)).toBe(0); const d = hit(s, t, { amount: 5 }); for (const e of l.slice(0, 2)) about(power(s, e), d * part('lg_tyrants_chain')); expect(power(s, l[2]!)).toBe(0);
    run(s.w, 5.1); const was = power(s, l[0]!); hit(s, t, { amount: 5 }); expect(power(s, l[0]!)).toBe(was);
  },
  lg_wager: () => { const s = gear('lg_wager'), t = foe(s.w, s.p, 2), out = () => mean(120, () => hit(s, t)), take = () => mean(120, () => { s.p.hp = s.p.stats.maxHp; return strike(s, t, 10); }), v = part('lg_wager'), at = (sec: number) => { s.w.state.time = sec; }; at(3); about(out(), 1 + v, 0.02); about(take(), 10, 0.02); at(9); about(out(), 1, 0.02); about(take(), 10 * (1 - v), 0.02); at(12.1); about(out(), 1 + v, 0.02); },
  lg_last_coal: () => { const s = gear('lg_last_coal'), n = gear(null), go = (x: Scene) => { x.p.ult = 0; kill(x, foe(x.w, x.p, 2)); return x.p.ult; }; expect(go(s) - go(n)).toBeCloseTo(val('lg_last_coal'), 5); },
  // ---------------------------------------------------------- Mythisches
  lg_white_heart: () => {
    const s = gear('lg_white_heart'), t = foe(s.w, s.p, 2), max = s.p.stats.maxHp, v = part('lg_white_heart'); const first = strike(s, t, max * 0.4); about(first / max, 0.4 * (1 - v)); const total = first / (1 - v), after = s.p.hp; run(s.w, 2.5); expect((after - s.p.hp) / total).toBeCloseTo(v / 2, 2); run(s.w, 3); expect((max - s.p.hp) / total).toBeCloseTo(1, 2); const end = s.p.hp; run(s.w, 1); expect(s.p.hp).toBe(end);
    const k = gear('lg_white_heart'), b = foe(k.w, k.p, 2), prey = foe(k.w, k.p, 3), hurt = strike(k, b, max * 0.4) / (1 - v); kill(k, prey); const from = k.p.hp; run(k.w, 5.2); expect((from - k.p.hp) / hurt).toBeCloseTo(v / 2, 2); // Sieg löscht die Hälfte
    s.p.hp = max * 0.3; strike(s, t, max * 0.5); expect(s.p.downed).toBe(false); s.p.hp = Math.min(s.p.hp, max * 0.1); run(s.w, 5); expect(s.p.downed).toBe(true); // Aufgeschobenes tötet
    const q = stage([{ id: 'lg_white_heart', value: 50 }, { id: 'lg_last_watch', value: 30 }]); q.p.hp = max * 0.3; strike(q, foe(q.w, q.p, 2), max * 0.5); q.p.hp = max * 0.05; run(q.w, 5); expect(q.p.downed).toBe(false); expect(q.p.hp / max).toBeCloseTo(0.3);
  },
  lg_kings_promise: () => { const s = gear('lg_kings_promise'), t = foe(s.w, s.p, 2), left = 1 - part('lg_kings_promise'); s.p.cooldowns.probe = 100; block(s, t); const a = s.p.cooldowns.probe!; expect(a).toBeGreaterThan(95); parry(s, t); const b = s.p.cooldowns.probe!; about(b, a * left, 0.03); parry(s, t); expect(s.p.cooldowns.probe).toBeGreaterThan(b - 3); run(s.w, 4); const c = s.p.cooldowns.probe!; parry(s, t); about(s.p.cooldowns.probe!, c * left, 0.06);
    const q = gear('lg_kings_promise'), e = foe(q.w, q.p, 2), away = foe(q.w, q.p, 7), pal = buddy(q.w), out = buddy(q.w, 'shade', -8); parry(q, e); about(power(q, e), 2); expect(power(q, away)).toBe(0); for (const a of [q.p, pal]) about(a.shield / a.stats.maxHp, 0.1, 0.02); expect(out.shield).toBe(0); },
  lg_deep_voice: () => { const s = gear('lg_deep_voice'); run(s.w, 1); const t = foe(s.w, s.p, 7), far = foe(s.w, s.p, 10); t.mem.alert = false; t.maxPoise = t.poise = 100; run(s.w, 1); expect(power(s, t)).toBe(0); t.mem.alert = true; run(s.w, 1); about(power(s, t), part('lg_deep_voice')); expect(Math.abs(t.x - s.p.x)).toBeLessThan(2.6); expect(has(t, 'wet')).toBe(true); expect(power(s, far)).toBe(0); run(s.w, 8.5); about(power(s, t), part('lg_deep_voice')); run(s.w, 1); about(power(s, t), 2 * part('lg_deep_voice')); },
  lg_final_link: () => { const s = gear('lg_final_link'), t = foe(s.w, s.p, 2), f = () => factor(s, 'lg_final_link', t, val('lg_final_link')), n = (k: number) => { for (let i = 0; i < k; i++) { hit(s, t, { amount: 0.01 }); hit(s, t, { amount: 0.01 }) /* eine Salve zählt einmal */; run(s.w, 0.22); } }; n(24); expect(f()).toBe(1); expect(has(t, 'burn')).toBe(false); n(1); expect(f()).toBeCloseTo(1 + part('lg_final_link')); about(hit(s, t), 1 + part('lg_final_link')); expect(has(t, 'burn')).toBe(true); run(s.w, 5.6); expect(f()).toBeGreaterThan(1); run(s.w, 0.3); expect(f()).toBe(1); n(24); expect(f()).toBe(1); n(1); expect(f()).toBeGreaterThan(1); },
  lg_black_sun: () => { const s = gear('lg_black_sun'), t = foe(s.w, s.p, 1.5), edge = foe(s.w, s.p, 6), out = foe(s.w, s.p, 8), v = part('lg_black_sun'); walk(s, 0.3); put(s, t, 1.5); put(s, edge, 6); put(s, out, 8); const at = power(s, t); run(s.w, 0.8); expect(power(s, t)).toBe(at); run(s.w, 2.4); about(power(s, t) - at, 3 * v); expect(power(s, edge)).toBe(0); run(s.w, 2); about(power(s, edge), v); expect(power(s, out)).toBe(0); walk(s, 0.5); const d = power(s, t); run(s.w, 0.8); expect(power(s, t)).toBe(d); for (const e of [t, edge, out]) e.dead = true; s.w.drain(); expect(fx(run(s.w, 4), 'black_sun')).toBe(0); },
  lg_two_shadows: () => { const s = gear('lg_two_shadows', 'arcanist'), t = foe(s.w, s.p, 9), v = part('lg_two_shadows'), out = () => mean(120, () => hit(s, t)), take = () => mean(120, () => { s.p.hp = s.p.stats.maxHp; return strike(s, t, 10); }), use = () => { cast(s.w, s.p, 'frost_nova', s.p, 1); }; about(take(), 10 * (1 - v), 0.02); about(out(), 1, 0.02); use(); about(out(), 1 + v, 0.02); about(take(), 10, 0.02); use(); expect(factor(s, 'lg_two_shadows', t, 22)).toBe(1); },
  // ---------------------------------------------------------- Frostkrone
  lg_snow_shovel: () => { // der Hieb selbst trifft mit, darum zählt der Unterschied
    const go = (id: string | null) => { const s = gear(id, 'guardian'), near = foe(s.w, s.p, 5.6), side = foe(s.w, s.p, 0, 5), far = foe(s.w, s.p, 9.5), out: number[] = [], swing = (move: string) => { put(s, near, 5.6); s.p.facing = Math.PI / 2; const was = power(s, near), ev = cast(s.w, s.p, move, near, 1); out.push(power(s, near) - was); return fx(ev, 'snow_plough'); }; near.maxPoise = near.poise = 100; const n = [swing(FIRST), swing(HEAVY)]; return { s, near, side, far, out, n, swing, moved: near.x - s.p.x }; }, v = part('lg_snow_shovel'), a = go('lg_snow_shovel'), b = go(null);
    expect(a.n).toEqual([0, 1]); expect(b.n).toEqual([0, 0]); expect(a.out[0]).toBe(b.out[0]); expect(a.out[1]! - b.out[1]!).toBeGreaterThan(v * 0.8); expect(a.out[1]! - b.out[1]!).toBeLessThan(v * 1.2); expect(has(a.near, 'chill')).toBe(true); expect(a.moved).toBeGreaterThan(b.moved + 0.2); expect(power(a.s, a.side)).toBe(power(b.s, b.side)); expect(power(a.s, a.far)).toBe(power(b.s, b.far)); expect(a.swing(HEAVY)).toBe(0); run(a.s.w, 2.2); expect(a.swing(HEAVY)).toBe(1);
  },
  lg_sledge_runners: () => {
    const s = gear('lg_sledge_runners'), t = foe(s.w, s.p, 0.6), far = foe(s.w, s.p, 6), v = part('lg_sledge_runners'); run(s.w, 0.5); expect(power(s, t)).toBe(0); dodge(s, 0.5); expect(s.p.statuses.find((x) => x.id === 'haste')!.dur).toBeCloseTo(3); about(power(s, t), v); expect(has(t, 'chill')).toBe(true); run(s.w, 1); about(power(s, t), 2 * v); expect(power(s, far)).toBe(0); expect(s.w.state.zones.length).toBeGreaterThan(1);
    walk(s, 1.5); run(s.w, 3.2); expect(s.w.state.zones).toHaveLength(0); const end = power(s, t); run(s.w, 2); expect(power(s, t)).toBe(end);
  },
  lg_lullaby: () => {
    const s = gear('lg_lullaby', 'guardian'), b = buddy(s.w, 'shade', -5), out = buddy(s.w, 'shade', -10), t = foe(s.w, s.p, 0, 7), far = foe(s.w, s.p, 0, 9.5), big = foe(s.w, s.p, 0, -7), v = part('lg_lullaby'), use = () => cast(s.w, s.p, 'warding_banner', { x: s.p.x, z: s.p.z + 1 }, 0.8); big.boss = { id: 'ash_tyrant', phase: 1, phases: 1, transition: 0 };
    let notes = 0; for (let i = 0; i < 5; i++) { notes += fx(use(), 'lullaby_note'); } expect(notes).toBe(5); const was = [t, far].map((e) => power(s, e)); expect(b.shield).toBe(0); expect(fx(use(), 'lullaby')).toBe(1);
    about(power(s, t) - was[0]!, v); expect(has(t, 'freeze')).toBe(true); expect(power(s, far)).toBe(was[1]); expect([has(big, 'freeze'), has(big, 'chill')]).toEqual([false, true]); for (const a of [s.p, b]) about(a.shield / a.stats.maxHp, 0.12, 0.02); expect(out.shield).toBe(0);
  },
  // ---------------------------------------------------------- Hinter vereisten Türen
  lg_millrun: () => {
    const s = gear('lg_millrun'), t = foe(s.w, s.p, 2), side = foe(s.w, s.p, 0, 2.7), far = foe(s.w, s.p, 0, -6), v = part('lg_millrun'); side.maxPoise = side.poise = 100; hit(s, t); run(s.w, 0.5); expect(s.w.state.zones).toHaveLength(0); hit(s, t, { heavy: true, amount: 0.001 }); expect(s.w.state.zones.map((z) => z.look)).toEqual(['millstone']); run(s.w, 1.2);
    const from = Math.atan2(side.x - s.p.x, side.z - s.p.z); run(s.w, 2.3); expect(power(s, side)).toBeGreaterThan(v * 0.9); expect(Math.abs(Math.atan2(side.x - s.p.x, side.z - s.p.z)) + Math.abs(from)).toBeGreaterThan(0.2); expect(power(s, far)).toBe(0); hit(s, t, { heavy: true, amount: 0.001 }); run(s.w, 1); expect(s.w.state.zones).toHaveLength(0); run(s.w, 3.6); hit(s, t, { heavy: true, amount: 0.001 }); expect(s.w.state.zones).toHaveLength(1);
  },
  lg_bear_trap: () => {
    const s = gear('lg_bear_trap'), v = part('lg_bear_trap'), x = s.p.x, z = s.p.z, t = foe(s.w, s.p, 6), o = foe(s.w, s.p, 7); dodge(s, 1); expect(s.w.state.zones.map((q) => [q.look, q.x, q.z])).toEqual([['set_trap', x, z]]); expect(power(s, t)).toBe(0); for (const e of [t, o]) { e.x = e.px = x; e.z = e.pz = z; } s.w.grid.rebuild(s.w.state.actors);
    expect(fx(run(s.w, 0.1), 'trap_bite')).toBe(1); about(power(s, t) + power(s, o), v); const caught = power(s, t) ? t : o; expect(caught.statuses.find((q) => q.id === 'root')!.dur).toBeCloseTo(1.5); run(s.w, 1.6); expect(s.w.state.zones).toHaveLength(0);
    for (let i = 0; i < 5; i++) { put(s, t, 9); put(s, o, 9); dodge(s, 0.5, i % 2 ? 1 : -1); dodge(s, 2.7, 0); } expect(s.w.state.zones.filter((q) => q.look === 'set_trap')).toHaveLength(3);
  },
  lg_snuffer: () => { const s = gear('lg_snuffer'), t = foe(s.w, s.p, 4.8), far = foe(s.w, s.p, 5.4), take = (e: Actor | null) => mean(120, () => { s.p.hp = s.p.stats.maxHp; return strike(s, e, 10); }); about(take(t), 10, 0.02); about(take(null), 10, 0.02); about(take(far), 10 * (1 - part('lg_snuffer')), 0.02); },
  lg_clapper: () => {
    const s = gear('lg_clapper'), v = part('lg_clapper'), t = foe(s.w, s.p, 5), far = foe(s.w, s.p, 7.5); t.mem.alert = far.mem.alert = false; run(s.w, 1); expect(power(s, t)).toBe(0); t.mem.alert = true; run(s.w, 0.5); about(power(s, t), v); expect(t.statuses.find((x) => x.id === 'stun')!.dur).toBeCloseTo(1.6); expect(power(s, far)).toBe(0); run(s.w, 13); about(power(s, t), v); run(s.w, 1); about(power(s, t), 2 * v);
    const q = gear('lg_clapper'), b = foe(q.w, q.p, 4); b.boss = { id: 'ash_tyrant', phase: 1, phases: 1, transition: 0 }; run(q.w, 0.5); about(power(q, b), 2 * v); expect(has(b, 'stun')).toBe(false);
  },
  lg_ladle: () => {
    const s = gear('lg_ladle', 'guardian'), v = part('lg_ladle'), t = foe(s.w, s.p, 7), side = foe(s.w, s.p, 4, 3.4), far = foe(s.w, s.p, 9.5), home = { x: s.p.x, z: s.p.z }, use = () => { s.p.x = s.p.px = home.x; s.p.z = s.p.pz = home.z; const was = power(s, t), ev = cast(s.w, s.p, 'warding_banner', { x: home.x + 1, z: home.z }, 0.8); return [power(s, t) - was, fx(ev, 'ladle_wave')] as const; }; t.maxPoise = t.poise = 100;
    for (let i = 0; i < 3; i++) expect(use()).toEqual([0, 0]); const x = t.x, [d, n] = use(); about(d, v); expect(n).toBe(1); expect(has(t, 'wet')).toBe(true); expect(t.x).toBeGreaterThan(x + 0.8); expect([power(s, side), power(s, far)]).toEqual([0, 0]); expect(use()[1]).toBe(0);
  },
  lg_harpoon: () => {
    const s = gear('lg_harpoon'), v = part('lg_harpoon'), near = foe(s.w, s.p, 3), mid = foe(s.w, s.p, 0, 6), t = foe(s.w, s.p, -10), out = foe(s.w, s.p, 0, -13.5); t.maxPoise = t.poise = 100; run(s.w, 1); about(power(s, t), v); expect(Math.abs(t.x - s.p.x)).toBeLessThan(3); expect([near, mid, out].map((e) => power(s, e))).toEqual([0, 0, 0]); run(s.w, 4.5); expect(power(s, mid)).toBe(0); run(s.w, 1.5); about(power(s, mid), v); about(power(s, t), v);
  },
  lg_hammer_beat: () => {
    const s = gear('lg_hammer_beat'), v = part('lg_hammer_beat'), t = foe(s.w, s.p, 3), near = foe(s.w, s.p, 4.8), far = foe(s.w, s.p, 7), tap = () => hit(s, t, { amount: 0.001 }); expect(fx(run(s.w, 0.4), 'hammer_beat')).toBe(1); tap(); tap(); expect(power(s, near)).toBe(0); run(s.w, 0.5); about(power(s, near), v); expect(power(s, far)).toBe(0);
    tap(); run(s.w, 3.5); tap(); run(s.w, 0.4); about(power(s, near), v); expect(fx(run(s.w, 1), 'hammer_beat')).toBe(1); run(s.w, 1); tap(); run(s.w, 0.5); about(power(s, near), v); // zu spät
  },
  lg_smoke_kettle: () => {
    const s = gear('lg_smoke_kettle'), v = part('lg_smoke_kettle'), t = foe(s.w, s.p, 2.5), far = foe(s.w, s.p, 5), take = () => mean(120, () => { s.p.hp = s.p.stats.maxHp; return strike(s, null, 10); }); about(strike(s, null, 10), 10); run(s.w, 0.1); about(take(), 10 * (1 - v), 0.02); s.p.x = s.p.px -= 4; about(take(), 10, 0.02); s.p.x = s.p.px += 4; run(s.w, 5.2); about(power(s, t), 5 * 0.3); expect(power(s, far)).toBe(0); expect(s.w.state.zones).toHaveLength(0); about(take(), 10, 0.02); expect(s.w.state.zones).toHaveLength(0); run(s.w, 5); strike(s, null, 10); expect(s.w.state.zones).toHaveLength(1);
  },
  // ---------------------------------------------------------- Wüste am Leuchtturm
  lg_marshal_chain: () => {
    const s = gear('lg_marshal_chain'), v = part('lg_marshal_chain'), t = foe(s.w, s.p, 2), near = foe(s.w, s.p, 6), third = foe(s.w, s.p, 8.5); hit(s, t); expect(power(s, near)).toBe(0); // nur ein schwerer Angriff kettet
    hit(s, t, { heavy: true, amount: 0.001 }); let a = power(s, t), b = power(s, near); hit(s, t, { amount: 4 }); about((power(s, near) - b) / (power(s, t) - a), v); a = power(s, t); b = power(s, near); hit(s, near, { amount: 4 }); about((power(s, t) - a) / (power(s, near) - b), v); expect(power(s, third)).toBe(0);
    const ev = run(s.w, 5.1); expect(fx(ev, 'chain_bind')).toBe(1); expect(fx(ev, 'chain_taut')).toBeGreaterThan(5); b = power(s, near); hit(s, t, { heavy: true }); hit(s, t); expect(power(s, near)).toBe(b); run(s.w, 1); hit(s, t, { heavy: true, amount: 0.001 }); hit(s, t); expect(power(s, near)).toBeGreaterThan(b);
    const lone = gear('lg_marshal_chain'), x = foe(lone.w, lone.p, 2), off = foe(lone.w, lone.p, 9.5); hit(lone, x, { heavy: true }); hit(lone, x); expect(power(lone, off)).toBe(0);
  },
  lg_nesrin_lens: () => {
    const s = gear('lg_nesrin_lens'), v = part('lg_nesrin_lens'), calm = fx(run(s.w, 1.5), 'lens_ready'), t = foe(s.w, s.p, 2), row = foe(s.w, s.p, 8), side = foe(s.w, s.p, 5, 2.5), far = foe(s.w, s.p, 11), tap = () => hit(s, t, { amount: 0.001 }); expect(calm).toBe(0); // ohne Kampf sammelt sie nicht
    for (const x of [t, row, side, far]) x.mem.alert = true; run(s.w, 0.8); tap(); expect(power(s, row)).toBe(0); expect(fx(run(s.w, 0.5), 'lens_ready')).toBe(1); tap(); about(power(s, row), v); about(power(s, t), v, 0.08); expect(has(row, 'dazzled')).toBe(true); expect([power(s, side), power(s, far)]).toEqual([0, 0]);
    const once = power(s, row); run(s.w, 4.5); tap(); expect(power(s, row)).toBe(once); run(s.w, 1.7); expect(has(row, 'dazzled')).toBe(false); tap(); about(power(s, row), 2 * v);
    const m = gear('lg_nesrin_lens'), e = foe(m.w, m.p, 2); e.mem.alert = true; walk(m, 3); expect(m.p.mem.lgLens).toBeFalsy(); // im Laufen auch nicht
  },
  lg_last_daylight: () => {
    const s = gear('lg_last_daylight'), v = part('lg_last_daylight'), calm = fx(run(s.w, 6), 'daylight_sweep'), l = [foe(s.w, s.p, 4), foe(s.w, s.p, -3, 3), foe(s.w, s.p, 0, -6)], far = foe(s.w, s.p, 9); expect(calm).toBe(0); for (const t of [...l, far]) t.mem.alert = true;
    let blind = false; for (let i = 0; i < 47; i++) { run(s.w, 0.1); blind ||= l.some((t) => has(t, 'dazzled')); } expect(blind).toBe(true); for (const t of l) about(power(s, t), v); expect(power(s, far)).toBe(0); run(s.w, 5); for (const t of l) about(power(s, t), 2 * v); s.p.hp = s.p.stats.maxHp * 0.3; run(s.w, 5); for (const t of l) about(power(s, t), 4 * v, 0.3);
  },
  // ---------------------------------------------------------- Nebelmeer
  lg_cast_net: () => {
    const s = gear('lg_cast_net'), v = part('lg_cast_net'), t = foe(s.w, s.p, 8), o = foe(s.w, s.p, 0, 8), shoot = (from: Actor, dir: number, x = from.x, z = from.z) => s.w.spawnProjectile({ look: 'arrow', element: 'physical', team: 'foes', ownerId: from.id, x, z, dir, speed: 14, life: 2, radius: 0.3, pierce: 0, homing: 0, targetId: 0, mem: { spec: { amount: 10, flat: true, element: 'physical', canCrit: false } } }), full = s.p.hp;
    shoot(t, Math.PI / 2 * 3, s.p.x + 6, s.p.z + 1.6); expect(fx(run(s.w, 1.2), 'net_catch')).toBe(0); expect(s.p.hp).toBe(full); // fliegt vorbei
    shoot(t, -Math.PI / 2); const ev = run(s.w, 1.1); expect(fx(ev, 'net_catch')).toBe(1); expect(s.p.hp).toBe(full); about(power(s, t), v); expect(t.statuses.find((x) => x.id === 'root')).toBeTruthy(); expect(power(s, o)).toBe(0);
    shoot(o, Math.PI); run(s.w, 1); expect(s.p.hp).toBeLessThan(full); expect(power(s, o)).toBe(0); run(s.w, 3.4); shoot(o, Math.PI); run(s.w, 1.1); about(power(s, o), v); // erst nach 5 s wieder
    const q = gear('lg_cast_net'), e = foe(q.w, q.p, 8); q.w.spawnProjectile({ look: 'arrow', element: 'physical', team: 'foes', ownerId: e.id, x: e.x, z: e.z, dir: -Math.PI / 2, speed: 14, life: 2, radius: 0.3, pierce: 0, homing: 0, targetId: 0, mem: { spec: { amount: 10, flat: true, element: 'physical' } } }); e.dead = true; const hp = q.p.hp; run(q.w, 1); expect(q.p.hp).toBe(hp); // Schütze schon gefallen
  },
  lg_coast_fires: () => {
    const s = gear('lg_coast_fires', 'guardian'), v = part('lg_coast_fires'), mid = foe(s.w, s.p, 4, 0.9), side = foe(s.w, s.p, 4, 3), home = { x: s.p.x, z: s.p.z }, light = (dx: number) => { s.p.x = s.p.px = home.x + dx; s.p.z = s.p.pz = home.z; return cast(s.w, s.p, 'warding_banner', { x: s.p.x, z: s.p.z + 1 }, 0.4); }, fires = () => s.w.state.zones.filter((z) => z.look === 'coast_fire');
    light(0); expect(fires()).toHaveLength(1); expect(fx(run(s.w, 1), 'coast_band')).toBe(0); expect(power(s, mid)).toBe(0); light(8); expect(fires().map((z) => Math.round(z.x - home.x))).toEqual([0, 8]); const was = power(s, mid); run(s.w, 2); about(power(s, mid) - was, 4 * v); expect(power(s, side)).toBe(0);
    light(24); expect(fires()).toHaveLength(2); const end = power(s, mid); expect(fx(run(s.w, 1), 'coast_band')).toBe(0); expect(power(s, mid)).toBe(end); run(s.w, 8); expect(fires()).toHaveLength(0); // zu weit auseinander, dann ausgebrannt
  },
  lg_captains_coat: () => {
    const s = gear('lg_captains_coat'), v = part('lg_captains_coat'), max = s.p.stats.maxHp, t = foe(s.w, s.p, 5), far = foe(s.w, s.p, 7.5); t.mem.alert = far.mem.alert = false; strike(s, t, max * 0.4); const low = s.p.hp; expect(fx(run(s.w, 1), 'runa_flood')).toBe(0); expect(s.p.hp).toBe(low); // keine Flut ohne Kampf
    t.mem.alert = true; expect(fx(run(s.w, 0.4), 'runa_flood')).toBe(1); expect((s.p.hp - low) / (max - low)).toBeCloseTo(v, 1); about(power(s, t), 2); expect(has(t, 'wet')).toBe(true); expect(power(s, far)).toBe(0);
    const hp = s.p.hp; run(s.w, 9); expect(s.p.hp).toBe(hp); run(s.w, 1.2); about(power(s, t), 4); expect(s.p.hp).toBe(hp); // seitdem nichts verloren
  },
  // ---------------------------------------------------------- Land im Morgen
  lg_shuttle: () => { // das Banner trifft niemanden, also zählt nur das Schiffchen
    const s = gear('lg_shuttle', 'guardian'), v = part('lg_shuttle'), { x, z } = s.p, at = (px: number) => { s.p.x = s.p.px = px; s.p.z = s.p.pz = z; }, use = () => { s.p.cooldowns = {}; s.p.energy = s.p.stats.maxEnergy; return cast(s.w, s.p, 'warding_banner', { x: s.p.x, z: z + 1 }, 0.8); }, pins = () => s.w.state.zones.filter((q) => q.look === 'thread_pin');
    expect(fx(use(), 'thread_pull')).toBe(0); expect(pins()).toHaveLength(1); const pin = pins()[0]!; expect(fx(use(), 'thread_pull')).toBe(0); expect(pins()).toEqual([pin]); // wer stehen bleibt, spannt keinen Faden
    const px = pin.x, row = [3, 6].map((d) => foe(s.w, s.p, px + d - s.p.x)), side = foe(s.w, s.p, px + 4 - s.p.x, 3.4), far = foe(s.w, s.p, px - 3 - s.p.x); at(px + 8); s.w.grid.rebuild(s.w.state.actors); const ev = use(); expect(fx(ev, 'thread_pull')).toBe(1); for (const t of row) { about(power(s, t), v); expect(has(t, 'slow')).toBe(true); } expect([power(s, side), power(s, far)]).toEqual([0, 0]);
    expect(pins()).toHaveLength(1); expect(pins()[0]!.x).toBeGreaterThan(px + 6); run(s.w, 8.2); expect(pins()).toHaveLength(0); at(px); expect(fx(use(), 'thread_pull')).toBe(0); expect(x).toBeCloseTo(px, 0); // zu lange gewartet: Er steckt neu
  },
  lg_straw_hat: () => {
    const id = 'lg_straw_hat', s = gear(id), t = foe(s.w, s.p, 2), out = foe(s.w, s.p, -4), v = part(id), take = (e: Actor) => mean(120, () => { s.p.hp = s.p.stats.maxHp; return strike(s, e, 10); }), suns = () => s.w.state.zones.filter((q) => q.look === 'sun_patch'); hit(s, t); expect(suns()).toHaveLength(0); expect(fx([...(hit(s, t, { heavy: true, amount: 0.001 }), s.w.drain())], 'sun_falls')).toBe(1); expect(suns()).toHaveLength(1);
    about(mean(120, () => hit(s, t)), 1 + v, 0.02); about(mean(120, () => hit(s, out)), 1, 0.02); about(take(t), 10 * (1 - v), 0.02); about(take(out), 10, 0.02); hit(s, out, { heavy: true, amount: 0.001 }); expect(suns()).toHaveLength(1); run(s.w, 8.3); expect(suns()).toHaveLength(0); expect(factor(s, id, t, val(id))).toBe(1); hit(s, t, { heavy: true, amount: 0.001 }); expect(suns()).toHaveLength(0); run(s.w, 4); hit(s, t, { heavy: true, amount: 0.001 }); expect(suns()).toHaveLength(1);
  },
  lg_key_bunch: () => {
    for (const cls of CLASS_IDS) {
      const s = gear('lg_key_bunch', cls), l = s.p.setup!.abilities, near = foe(s.w, s.p, 0, 5.5), far = foe(s.w, s.p, 0, -7.5), home = { x: s.p.x, z: s.p.z }, v = part('lg_key_bunch');
      const use = (id: string) => { s.p.energy = s.p.stats.maxEnergy; s.p.cooldowns = Object.fromEntries(Object.entries(s.p.cooldowns).filter(([k]) => k !== id)); const ev = cast(s.w, s.p, id, { x: home.x + 1, z: home.z }, 1.2); s.p.x = s.p.px = home.x; s.p.z = s.p.pz = home.z; put(s, near, 0, 5.5); put(s, far, 0, -7.5); return ev; };
      expect(new Set(l).size, cls).toBe(4); let turned = 0; for (const id of [l[0], l[0], l[1], l[2]]) { const ev = use(id); turned += fx(ev, 'key_turn'); expect(fx(ev, 'locks_open'), cls).toBe(0); } expect(turned, cls).toBe(3);
      const lost = [power(s, near), power(s, far)], ev = use(l[3]); expect(fx(ev, 'locks_open'), cls).toBe(1); expect(power(s, near) - lost[0]!, cls).toBeGreaterThan(v * 0.9); expect(power(s, far) - lost[1]!, cls).toBeLessThan(v * 0.9 + 3); for (const id of l) expect(s.p.cooldowns[id] ?? 0, `${cls} ${id}`).toBe(0);
      for (const id of l) expect(fx(use(id), 'locks_open'), cls).toBe(0); expect(Object.keys(s.p.cooldowns).length).toBeGreaterThan(0); run(s.w, 16); expect(fx(use(l[0]), 'locks_open'), cls).toBe(1);
    }
  },
};
/** Schaden eines Schlags von 10 gegen diesen Helden ohne weiteren Schutz */
const strikeOf = (b: Actor) => 10 * (1 - b.stats.armor / (b.stats.armor + 60 + 12));

it('deckt jedes Einzelstück der Erweiterung ab', () => { expect(RELICS).toHaveLength(LEGENDARIES.filter((l) => !UNDER.includes(l.id)).length - 21); expect(Object.keys(proofs).sort()).toEqual(RELICS.map((l) => l.id).sort()); for (const l of RELICS) expect(Object.keys(Effects.get(l.id)).length, l.id).toBeGreaterThan(1); });
describe('Wirkung in der Simulation', () => { for (const l of RELICS) it(`${l.item} (${l.id})`, () => proofs[l.id]!()); });

/** Alles zugleich, auch die Sets und die Älteren: nichts löst sich gegenseitig endlos aus */
describe('alle Stücke zugleich', () => {
  const all: EffectRef[] = [...LEGENDARIES.map((l) => ({ id: l.id, value: l.value })), ...SETS.flatMap((s) => s.bonuses.map((b) => b.effect))];
  for (const c of CLASS_IDS) it(`Dauerlauf ${c}: gesund und bitgleich`, () => { expect(marathon(c, all, 40)).toBe(marathon(c, all, 40)); }, 60_000);
});

/** Bedingungen, die das Messgefecht nicht von selbst liefert */
const AID: Record<string, EffectRef[]> = { lg_venom_ledger: [{ id: 'tr_venom', value: 12 }], lg_mended_sky: [{ id: 'tr_vigil', value: 12 }], lg_frozen_tear: [{ id: 'tr_rime', value: 12 }] };
it('bleibt jedes Stück im Rahmen', () => {
  const full = !!process.env.BALANCE;
  for (const l of RELICS) {
    if (!full && !HEAVYWEIGHTS.includes(l.id)) continue;
    const g = weigh(l.classes ?? CLASS_IDS, [{ id: l.id, value: l.value }], AID[l.id]), top = l.mythic ? 35 : 25; if (full) process.stdout.write(`BAL ${l.id.padEnd(20)} ${String(l.value).padStart(4)} Schaden ${g.damage.toFixed(1).padStart(6)} % Zähigkeit ${g.toughness.toFixed(1).padStart(6)} %\n`);
    expect(g.damage, `${l.id} Schaden`).toBeLessThan(top); expect(g.toughness, `${l.id} Zähigkeit`).toBeLessThan(top);
    if (HEAVYWEIGHTS.includes(l.id)) expect(Math.max(g.damage, g.toughness), `${l.id} bringt etwas`).toBeGreaterThan(5);
  }
}, 120_000);
/** Die Stärksten im Messgefecht; nur sie laufen jedes Mal mit */
const HEAVYWEIGHTS = ['lg_needle_thread', 'lg_venom_ledger', 'lg_living_bark', 'lg_pearl_coat', 'lg_final_link', 'lg_two_shadows', 'lg_wager'];
