/** Jede Prägung wirkt nachweislich in der Simulation. */
import { describe, expect, it } from 'vitest';
import type { Actor, EffectRef } from '../src/contracts/sim';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import { TRAITS, findTrait } from '../src/data/traits';
import type { World } from '../src/sim/World';
import { Effects } from '../src/sim/registry';
import { stagger } from '../src/sim/combat/damage';
import { rollDrops, updatePickups } from '../src/sim/loot';
import { BTN } from '../src/contracts/sim';
import { arena, buddy, dealt, foe, has, input, run } from './combat.kit';
import { gain } from './combat.traits.bench';

type Scene = { w: World; p: Actor };
/** Leere Bühne ohne Zufallskrits; `value` fehlt = Obergrenze der Prägung */
function stage(id: string | null, value?: number, cls: ClassId = 'guardian'): Scene {
  const effects: EffectRef[] = id ? [{ id, value: value ?? findTrait(id)!.cap }] : [], s = arena(cls, { effects }); s.p.stats.critChance = 0; s.p.stats.hpRegen = 0; s.p.stats.energyRegen = 0; s.p.stats.lifesteal = 0; return s;
}
const hit = (s: Scene, t: Actor, o: Partial<Parameters<World['damage']>[2]> = {}) => { const from = t.hp; s.w.damage(s.p, t, { amount: 1, element: 'physical', canCrit: false, ...o }); return from - t.hp; };
/** Mittlerer Schaden über viele Treffer; die Streuung von ±6 % mittelt sich heraus */
const mean = (n: number, f: () => number) => { let s = 0; for (let i = 0; i < n; i++) s += f(); return s / n; };
/** Verhältnis derselben Szene mit und ohne Prägung */
const ratio = (id: string, f: (s: Scene) => number, cls?: ClassId) => f(stage(id, undefined, cls)) / f(stage(null, undefined, cls));
const cap = (id: string) => findTrait(id)!.cap / 100;
const near = (v: number, want: number, tol = 0.03) => { expect(v).toBeGreaterThan(want - tol); expect(v).toBeLessThan(want + tol); };
const strike = (s: Scene, src: Actor, amount = 10) => { const from = s.p.hp; s.p.hp = Math.max(s.p.hp, 1); s.w.damage(src, s.p, { amount, flat: true, element: 'physical', canCrit: false }); return from - s.p.hp; };
const dodge = (s: Scene) => { s.p.action = null; s.p.stamina = s.p.stats.maxStamina; input(s.w, s.p.id, { mx: 1, buttons: BTN.dodge }); run(s.w, 0.05); };
const guard = (s: Scene, t: Actor, sec: number) => { input(s.w, s.p.id, { aimX: t.x, aimZ: t.z, buttons: BTN.guard }); run(s.w, sec); };
const die = (s: Scene, t: Actor) => { t.hp = 0.01; s.w.damage(s.p, t, { amount: 1, element: 'physical', canCrit: false }); };
/** Anteil der Treffer, nach denen der Status liegt */
const share = (id: string, status: string) => { const s = stage(id); let n = 0; for (let i = 0; i < 400; i++) { const t = foe(s.w, s.p, 2, 0, 1e6); hit(s, t); if (has(t, status)) n++; t.dead = true; s.w.state.actors.splice(s.w.state.actors.indexOf(t), 1); } return n / 400; };
const outgoing = (setup: (s: Scene) => Actor) => (s: Scene) => { const t = setup(s); return mean(300, () => hit(s, t)); };
const incoming = (setup: (s: Scene) => Actor, amount = 5) => (s: Scene) => { const t = setup(s); return mean(300, () => { const hp = s.p.hp, d = strike(s, t, amount); s.p.hp = hp; return d; }); };

const proofs: Record<string, () => void> = {
  tr_hunter: () => {
    near(ratio('tr_hunter', outgoing((s) => { const t = foe(s.w, s.p, 2); t.elite = ['swift']; return t; })), 1 + cap('tr_hunter')); near(ratio('tr_hunter', outgoing((s) => { const t = foe(s.w, s.p, 2); t.boss = { id: 'ash_tyrant', phase: 1, phases: 3, transition: 0 }; return t; })), 1 + cap('tr_hunter')); near(ratio('tr_hunter', outgoing((s) => foe(s.w, s.p, 2))), 1);
  },
  tr_opener: () => { const s = stage('tr_opener'), a = foe(s.w, s.p, 2), b = foe(s.w, s.p, 3), first = hit(s, a), second = hit(s, a); expect(first / second).toBeGreaterThan(1.3); expect(hit(s, b) / second).toBeGreaterThan(1.3); },
  tr_mercy: () => { const at = (f: number) => outgoing((s) => { const t = foe(s.w, s.p, 2, 0, 1e7); t.hp = f * 1e7; return t; }); near(ratio('tr_mercy', at(0.3)), 1 + cap('tr_mercy')); near(ratio('tr_mercy', at(0.5)), 1); },
  tr_pursuit: () => { const s = stage('tr_pursuit'), t = foe(s.w, s.p, 5), before = mean(100, () => hit(s, t)); dodge(s); near(mean(100, () => hit(s, t)) / before, 1 + cap('tr_pursuit'), 0.05); run(s.w, 2.6); near(mean(100, () => hit(s, t)) / before, 1, 0.05); },
  tr_riposte: () => { const s = stage('tr_riposte'), t = foe(s.w, s.p, 2), before = mean(100, () => hit(s, t)); guard(s, t, 0.6); strike(s, t); near(mean(100, () => hit(s, t)) / before, 1 + cap('tr_riposte'), 0.05); input(s.w, s.p.id, {}); run(s.w, 3.2); near(mean(100, () => hit(s, t)) / before, 1, 0.05); },
  tr_bloodrush: () => { const s = stage('tr_bloodrush'), t = foe(s.w, s.p, 2), before = mean(100, () => hit(s, t)); die(s, foe(s.w, s.p, 3)); near(mean(100, () => hit(s, t)) / before, 1 + cap('tr_bloodrush'), 0.05); run(s.w, 4.2); near(mean(100, () => hit(s, t)) / before, 1, 0.05); },
  tr_unbroken: () => { near(ratio('tr_unbroken', outgoing((s) => foe(s.w, s.p, 2))), 1 + cap('tr_unbroken')); near(ratio('tr_unbroken', outgoing((s) => { s.p.hp = s.p.stats.maxHp * 0.7; return foe(s.w, s.p, 2); })), 1); },
  tr_ember: () => near(share('tr_ember', 'burn'), cap('tr_ember'), 0.06), tr_rime: () => near(share('tr_rime', 'chill'), cap('tr_rime'), 0.07),
  tr_venom: () => near(share('tr_venom', 'poison'), cap('tr_venom'), 0.06), tr_gash: () => near(share('tr_gash', 'bleed'), cap('tr_gash'), 0.06),
  tr_shards: () => { const s = stage('tr_shards'), a = foe(s.w, s.p, 2), b = foe(s.w, s.p, 3.5), far = foe(s.w, s.p, 6); die(s, a); near(dealt(b) / s.p.stats.power, cap('tr_shards'), 0.12); expect(dealt(far)).toBe(0); expect(s.w.drain().some((e) => e.type === 'fx' && e.fx === 'bursting_husk')).toBe(true); },
  tr_flow: () => { const s = stage('tr_flow'), t = foe(s.w, s.p, 2); s.p.stats.critChance = 1; s.p.cooldowns.x = 5; hit(s, t, { canCrit: true }); expect(s.p.cooldowns.x).toBeCloseTo(5 - findTrait('tr_flow')!.cap, 5); hit(s, t, { canCrit: true }); expect(s.p.cooldowns.x).toBeCloseTo(5 - findTrait('tr_flow')!.cap, 5); s.p.stats.critChance = 0; run(s.w, 2.1); const left = s.p.cooldowns.x!; hit(s, t); expect(s.p.cooldowns.x).toBe(left); },
  tr_breach: () => near(ratio('tr_breach', (s) => { const t = foe(s.w, s.p, 2); stagger(s.w, t); return mean(300, () => hit(s, t)); }), 1 + cap('tr_breach')),
  tr_arc: () => { const s = stage('tr_arc'), a = foe(s.w, s.p, 2), b = foe(s.w, s.p, 5); s.p.stats.critChance = 1; hit(s, a, { canCrit: true }); s.p.stats.critChance = 0; near(dealt(b) / s.p.stats.power, cap('tr_arc') * s.p.stats.critDamage, 0.2); const once = dealt(b); s.p.stats.critChance = 1; hit(s, a, { canCrit: true }); expect(dealt(b)).toBe(once); },
  tr_echo: () => { const s = stage('tr_echo'), t = foe(s.w, s.p, 2); const row: number[] = []; for (let i = 0; i < 8; i++) { row.push(hit(s, t)); run(s.w, 0.05); } near(row[7]! / row[0]!, 1 + cap('tr_echo'), 0.25); for (let i = 0; i < 6; i++) expect(row[i]! / row[0]!).toBeLessThan(1.2); },
  tr_ward: () => { const s = stage('tr_ward'), t = foe(s.w, s.p, 2); s.p.hp = s.p.stats.maxHp * 0.4; strike(s, t, s.p.stats.maxHp * 0.02); expect(s.p.shield).toBe(0); strike(s, t, s.p.stats.maxHp * 0.12); near(s.p.shield / s.p.stats.maxHp, cap('tr_ward'), 0.01); s.p.shield = 0; strike(s, t, 1); expect(s.p.shield).toBe(0); },
  tr_feast: () => { const s = stage('tr_feast'); s.p.hp = s.p.stats.maxHp * 0.5; die(s, foe(s.w, s.p, 2)); near(s.p.hp / s.p.stats.maxHp - 0.5, cap('tr_feast'), 0.002); },
  tr_thorns: () => { const s = stage('tr_thorns'), t = foe(s.w, s.p, 2); guard(s, t, 0.6); strike(s, t); near(dealt(t) / s.p.stats.power, cap('tr_thorns'), 0.12); input(s.w, s.p.id, {}); run(s.w, 0.3); const was = dealt(t); strike(s, t); expect(dealt(t)).toBe(was); },
  tr_bastion: () => { near(ratio('tr_bastion', incoming((s) => { const t = foe(s.w, s.p, 2); t.elite = ['swift']; return t; })), 1 - cap('tr_bastion')); near(ratio('tr_bastion', incoming((s) => foe(s.w, s.p, 2))), 1); },
  tr_deflect: () => { near(ratio('tr_deflect', incoming((s) => foe(s.w, s.p, 8))), 1 - cap('tr_deflect')); near(ratio('tr_deflect', incoming((s) => foe(s.w, s.p, 2))), 1); },
  tr_respite: () => { const s = stage('tr_respite'), t = foe(s.w, s.p, 3); s.p.hp = s.p.stats.maxHp * 0.5; dodge(s); strike(s, t); near(s.p.hp / s.p.stats.maxHp - 0.5, cap('tr_respite'), 0.002); },
  tr_brace: () => { const s = stage('tr_brace'), t = foe(s.w, s.p, 2), take = () => mean(100, () => { const hp = s.p.hp, d = strike(s, t, 5); s.p.hp = hp; return d; }), before = take(); guard(s, t, 0.6); strike(s, t); s.p.guarding = false; near(take() / before, 1 - cap('tr_brace'), 0.05); },
  tr_draught: () => { near(ratio('tr_draught', (s) => { s.p.hp = s.p.stats.maxHp * 0.2; s.p.potions = 1; input(s.w, s.p.id, { buttons: BTN.potion }); run(s.w, 0.1); return s.p.hp / s.p.stats.maxHp - 0.2; }), 1 + cap('tr_draught')); },
  tr_vigil: () => { const s = stage('tr_vigil'); run(s.w, 0.5); expect(s.p.shield).toBe(0); foe(s.w, s.p, 5); run(s.w, 0.5); near(s.p.shield / s.p.stats.maxHp, cap('tr_vigil'), 0.01); s.p.shield = 0; run(s.w, 5); expect(s.p.shield).toBe(0); },
  tr_defiance: () => { const at = (f: number) => incoming((s) => { s.p.hp = s.p.stats.maxHp * f; return foe(s.w, s.p, 2); }); near(ratio('tr_defiance', at(0.3)), 1 - cap('tr_defiance')); near(ratio('tr_defiance', at(0.6)), 1); },
  tr_lightfoot: () => near(ratio('tr_lightfoot', (s) => { const from = s.p.stats.maxStamina; dodge(s); return from - s.p.stamina; }), 1 - cap('tr_lightfoot'), 0.05),
  tr_stride: () => near(ratio('tr_stride', (s) => { s.p.stamina = s.p.stats.maxStamina; input(s.w, s.p.id, { mx: 1, buttons: BTN.sprint }); run(s.w, 1); return s.p.stats.maxStamina - s.p.stamina; }), 1 - cap('tr_stride'), 0.05),
  tr_rush: () => { const s = stage('tr_rush'); die(s, foe(s.w, s.p, 2)); expect(has(s.p, 'haste')).toBe(true); run(s.w, findTrait('tr_rush')!.cap - 0.3); expect(has(s.p, 'haste')).toBe(true); run(s.w, 0.5); expect(has(s.p, 'haste')).toBe(false); },
  tr_burrs: () => { const s = stage('tr_burrs'), t = foe(s.w, s.p, -1.5); dodge(s); near(dealt(t) / s.p.stats.power, cap('tr_burrs'), 0.1); dodge(s); near(dealt(t) / s.p.stats.power, cap('tr_burrs'), 0.1); },
  tr_gold: () => near(haul('tr_gold', 'gold'), 1 + cap('tr_gold'), 0.04), tr_gather: () => { near(haul('tr_gather', 'essence'), 1 + cap('tr_gather'), 0.05); near(haul('tr_gather', 'shards'), 1, 0.01); },
  tr_reach: () => { const drawn = (id: string | null) => { const s = stage(id); s.w.spawnPickup({ kind: 'resource', resource: 'gold', amount: 1, ownerId: s.p.id, x: s.p.x + 6, z: s.p.z }); const k = s.w.state.pickups.at(-1)!, from = k.x; k.t = 5; for (let i = 0; i < 5; i++) updatePickups(s.w, 1 / 60); return from - k.x; }; expect(drawn(null)).toBe(0); expect(drawn('tr_reach')).toBeGreaterThan(0.5); },
  tr_spark: () => { const s = stage('tr_spark'); s.p.energy = 10; die(s, foe(s.w, s.p, 2)); expect(s.p.energy).toBeCloseTo(10 + findTrait('tr_spark')!.cap, 5); },
  tr_banner: () => { const by = (id: string | null, dx: number) => { const s = stage(id), b = buddy(s.w, 'arcanist', dx), t = foe(s.w, s.p, 2); b.stats.critChance = 0; run(s.w, 0.3); return mean(200, () => { const hp = t.hp; s.w.damage(b, t, { amount: 1, element: 'physical', canCrit: false }); return hp - t.hp; }); }; near(by('tr_banner', -2) / by(null, -2), 1 + cap('tr_banner')); near(by('tr_banner', -12) / by(null, -12), 1); },
  tr_aegis: () => { const by = (id: string | null) => { const s = stage(id), b = buddy(s.w), t = foe(s.w, s.p, 2); run(s.w, 0.3); return mean(200, () => { b.hp = b.stats.maxHp; s.w.damage(t, b, { amount: 5, flat: true, element: 'physical', canCrit: false }); return b.stats.maxHp - b.hp; }); }; near(by('tr_aegis') / by(null), 1 - cap('tr_aegis')); },
  tr_share: () => { const s = stage('tr_share'), b = buddy(s.w); b.stats.hpRegen = 0; b.hp = b.stats.maxHp * 0.5; die(s, foe(s.w, s.p, 2)); near(b.hp / b.stats.maxHp - 0.5, cap('tr_share'), 0.002); },
};
/** Ertrag vieler Bosse im Verhältnis zu dem ohne Prägung */
function haul(id: string, resource: string) {
  return ratio(id, (s) => { let n = 0; for (let i = 0; i < 60; i++) { s.w.state.pickups.length = 0; rollDrops(s.w, 'test_foe', s.p.x, s.p.z, 'boss', 10); n += s.w.state.pickups.filter((k) => k.resource === resource).reduce((a, k) => a + k.amount, 0); } return n; });
}

it('deckt jede Prägung ab', () => { expect(Object.keys(proofs).sort()).toEqual(TRAITS.map((t) => t.id).sort()); for (const t of TRAITS) expect(Effects.find(t.id), t.id).toBeTruthy(); });
describe('Wirkung in der Simulation', () => { for (const t of TRAITS) it(`${t.name} (${t.id})`, () => proofs[t.id]!()); });

it('wirkt nie über die Obergrenze hinaus, auch wenn eine Ausrüstung mehr behauptet', () => {
  const at = (v: number) => { const s = stage('tr_unbroken', v), t = foe(s.w, s.p, 2); return mean(200, () => hit(s, t)); }; near(at(900) / at(findTrait('tr_unbroken')!.cap), 1, 0.03);
  const cost = (v: number) => { const s = stage('tr_lightfoot', v), from = s.p.stats.maxStamina; dodge(s); return from - s.p.stamina; }; expect(cost(900)).toBeCloseTo(cost(findTrait('tr_lightfoot')!.cap), 5); expect(cost(-900)).toBeCloseTo(cost(0), 5);
});
it('reicht Auren auch an den Begleiter weiter, und von zwei Trägern zählt nur der stärkere', () => {
  const s = stage('tr_banner', 4), q = buddy(s.w, 'soulcaller', -2), b = s.w.addCompanion(s.p.id, 'c_healer', 1);
  q.setup!.effects = [{ id: 'tr_banner', value: 9 }]; q.mem.fx = undefined; run(s.w, 0.6); const lent = b.mem.tr_banner_lent; expect(lent.value).toBe(9); expect(lent.by).toBe(q.id); s.w.state.actors.splice(s.w.state.actors.indexOf(q), 1); b.x = b.px = s.p.x - 1; b.z = b.pz = s.p.z; run(s.w, 1); expect(b.mem.tr_banner_lent.value).toBe(4);
});
it('macht Prägungen des Helden den Begleiter nicht nebenbei stärker', () => {
  const power = (effects: EffectRef[]) => { const { w, p } = arena('guardian', { effects }), b = w.addCompanion(p.id, 'c_healer', 1); run(w, 0.2); return b.stats.power; }; expect(power(TRAITS.map((t) => ({ id: t.id, value: t.cap })))).toBe(power([]));
});
/** Mittel über alle Klassen im Messgefecht (combat.traits.bench): die Prägungen aller zehn Plätze zusammen */
it('bleibt eine vollständige Ausrüstung im Rahmen', () => {
  const all = (r: 'rare' | 'legendary', sets: number) => { const l = CLASS_IDS.map((c) => gain(c, r, sets, 45)), avg = (f: (g: (typeof l)[number]) => number) => l.reduce((s, g) => s + f(g), 0) / l.length; return { damage: avg((g) => g.damage), toughness: avg((g) => g.toughness) }; };
  const rare = all('rare', 2), legendary = all('legendary', 3); expect(rare.damage).toBeLessThan(15); expect(rare.toughness).toBeLessThan(10); expect(legendary.damage).toBeGreaterThan(12); expect(legendary.damage).toBeLessThan(30); expect(legendary.toughness).toBeGreaterThan(6); expect(legendary.toughness).toBeLessThan(20);
}, 180_000);
