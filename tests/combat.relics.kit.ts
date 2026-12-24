/** Bühne und Handgriffe für die Beweise der Einzelstücke und Sets. */
import { expect } from 'vitest';
import type { Actor, EffectRef, SimEvent } from '../src/contracts/sim';
import type { ClassId, WeaponType } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { World as Sim } from '../src/sim/World';
import { Abilities, Boons, Classes, Effects } from '../src/sim/registry';
import { arena, foe, input, run } from './combat.kit';
import { drive } from './combat.bot';
import { skirmish } from './combat.traits.bench';

export type Scene = { w: World; p: Actor };
/** Leere Bühne ohne Zufallskrits, Regeneration und Lebensraub */
export function stage(effects: EffectRef[], cls: ClassId = 'guardian', weapon?: WeaponType): Scene {
  const s = arena(cls, { effects, weapon }); Object.assign(s.p.stats, { critChance: 0, hpRegen: 0, energyRegen: 0, lifesteal: 0, armor: 0 }); return s;
}
export type Blow = Partial<Parameters<World['damage']>[2]>;
/** Direkter Treffer in Vielfachen der Kraft (±6 % Streuung) */
export const hit = (s: Scene, t: Actor, o: Blow = {}) => { const from = t.hp; s.w.damage(s.p, t, { amount: 1, element: 'physical', canCrit: false, ...o }); return (from - t.hp) / s.p.stats.power; };
export const mean = (n: number, f: () => number) => { let s = 0; for (let i = 0; i < n; i++) s += f(); return s / n; };
/** Sofortiger Multiplikator auf Treffer, ohne Streuung: fragt den Haken des Effekts selbst */
export const factor = (s: Scene, id: string, t: Actor, value: number, o: { heavy?: boolean; tags?: string[] } = {}) => Effects.get(id).outgoing!({ w: s.w, a: s.p, value, target: t, element: 'physical', heavy: !!o.heavy, tags: o.tags ?? [] });
export const about = (v: number, want: number, tol = 0.07) => { expect(v).toBeGreaterThan(want * (1 - tol)); expect(v).toBeLessThan(want * (1 + tol)); };
export const power = (s: Scene, t: Actor) => (t.stats.maxHp - t.hp) / s.p.stats.power;
/** Gegner schlägt zu; liefert das verlorene Leben */
export const strike = (s: Scene, src: Actor | null, amount = 10, to = s.p, o: Blow = {}) => { const from = to.hp; s.w.damage(src, to, { amount, flat: true, element: 'physical', canCrit: false, ...o }); return from - to.hp; };
export const kill = (s: Scene, t: Actor) => { t.hp = 0.001; s.w.damage(s.p, t, { amount: 1, element: 'physical', canCrit: false, tags: ['light'] }); expect(t.dead).toBe(true); };
/** Rolle nach links; `sec` danach */
export const dodge = (s: Scene, sec = 0.05, mx = -1) => { s.p.action = null; s.p.stamina = s.p.stats.maxStamina; input(s.w, s.p.id, { mx, buttons: BTN.dodge }); const ev = run(s.w, 1 / 60); input(s.w, s.p.id, {}); ev.push(...run(s.w, sec)); return ev; };
export const guard = (s: Scene, t: Actor, sec: number) => { s.p.stamina = s.p.stats.maxStamina; input(s.w, s.p.id, { aimX: t.x, aimZ: t.z, buttons: BTN.guard }); run(s.w, sec); };
export const release = (s: Scene, sec = 0.5) => { input(s.w, s.p.id, {}); run(s.w, sec); };
/** Block abseits des Parierfensters und Parade direkt nach dem Heben */
export const block = (s: Scene, t: Actor) => { guard(s, t, 0.6); strike(s, t, 5); release(s); };
export const parry = (s: Scene, t: Actor) => { release(s); guard(s, t, 0.05); strike(s, t, 5); release(s); };
/** Läuft hin und her, damit die Bühne nicht endet */
export const walk = (s: Scene, sec: number, buttons = 0) => { for (let i = 0; i < Math.round(sec * 60); i++) { s.p.stamina = s.p.stats.maxStamina; input(s.w, s.p.id, { mx: Math.floor(s.w.state.time / 2) % 2 ? 1 : -1, buttons }); s.w.step(); } input(s.w, s.p.id, {}); };
export const fx = (ev: SimEvent[], name: string) => ev.filter((e) => e.type === 'fx' && e.fx === name).length;
/** Versetzt einen Akteur neben den Helden */
export const put = (s: Scene, t: Actor, dx: number, dz = 0) => { t.x = t.px = s.p.x + dx; t.z = t.pz = s.p.z + dz; t.vx = t.vz = t.kx = t.kz = 0; s.w.grid.rebuild(s.w.state.actors); };

/** Dauerlauf mit allen Effekten zugleich, dazu alle Segen auf Anfangsrang. Prüft in jedem Tick, dass die Zahlen gesund sind; liefert den Endstand. */
export function marathon(cls: ClassId, effects: EffectRef[], sec: number): string {
  const { w, p } = arena(cls, { effects, seed: 11 }), b = w.addCompanion(p.id, 'c_healer', 1), home = { x: p.x, z: p.z }, skill = Classes.get(cls).weapons[0]!; let crowd = [0, 0, 0], foes: Actor[] = [], peak = 0, ticks = 0;
  w.state.run.boons[p.id] = Boons.all().filter((d) => !d.classId || d.classId === cls).filter((_, i) => i % 4 === 0).map((d) => ({ id: d.id, rank: 1 })); p.mem.fx = undefined; expect(Abilities.find(skill.light)).toBeTruthy();
  for (let i = 0; i < sec * 60; i++) {
    if (foes.every((e) => e.dead)) { p.x = p.px = home.x; p.z = p.pz = home.z; foes = [0, 1, 2, 3, 4, 5].map((k) => foe(w, p, 2 + (k % 3), k - 2.5, (k === 5 ? 40 : 6) * p.stats.power)); foes[5]!.elite = ['swift']; }
    const t = i % 420, live = foes.find((e) => !e.dead);
    if (t === 60 || t === 90) input(w, p.id, { mx: 1, buttons: BTN.dodge }); else if (t > 180 && t < 210) input(w, p.id, { aimX: live?.x ?? p.x, aimZ: live?.z ?? p.z, buttons: BTN.guard }); else if (t > 230 && t < 340) input(w, p.id, { mx: 1, buttons: BTN.sprint }); else if (t === 345) { p.potions = 1; input(w, p.id, { buttons: BTN.potion }); } else if (t < 400) drive(w, p); else input(w, p.id, {});
    if (i % 45 === 4 && live) { w.damage(live, p, { amount: p.stats.maxHp * 0.08, flat: true, element: i % 2 ? 'physical' : 'shadow' }); if (p.downed) { p.downed = false; p.hp = p.stats.maxHp; } if (b.downed) { b.downed = false; b.hp = b.stats.maxHp; } }
    w.step(); const ev = w.drain(); peak = Math.max(peak, ev.length); ticks++; crowd = [Math.max(crowd[0]!, w.state.zones.length), Math.max(crowd[1]!, w.state.actors.length), Math.max(crowd[2]!, w.state.actors.filter((a) => !a.dead).length)]; w.state.run.phase = 'active';
    for (const a of w.state.actors) for (const k of ['x', 'z', 'hp', 'shield', 'energy', 'stamina', 'ult', 'poise', 'kx', 'kz'] as const) if (!Number.isFinite(a[k])) throw new Error(`${k} von ${a.defId} ist ${a[k]} in Tick ${ticks}`);
    if (w.state.zones.length > 90 || w.state.actors.length > 400) throw new Error(`Flut in Tick ${ticks}: ${w.state.zones.length} Zonen, ${w.state.actors.length} Akteure`);
  }
  if (process.env.PEAK) process.stdout.write(`${cls} ${peak} ${crowd}\n`);
  expect(peak).toBeLessThan(400); expect(w).toBeInstanceOf(Sim);
  return JSON.stringify(w.state, (k, v) => (k === 'mem' ? undefined : v));
}

const plain = new Map<string, { damage: number; toughness: number }>();
/** Zuwachs in Prozent im Messgefecht. Zähigkeit ohne Fähigkeiten, wie bei den Prägungen. `aid` liefert die Bedingung (etwa Gift) auf beiden Seiten. */
export function weigh(classes: readonly ClassId[], effects: EffectRef[], aid: EffectRef[] = [], seeds = 3, sec = 40) {
  let damage = 0, toughness = 0;
  const base = (c: ClassId, seed: number, bare: boolean) => { const key = JSON.stringify([c, seed, bare, aid, sec]), v = plain.get(key) ?? skirmish(c, aid, sec, seed, bare); plain.set(key, v); return v; };
  for (const c of classes) { let d0 = 0, d1 = 0, t0 = 0, t1 = 0; for (let n = 0; n < seeds; n++) { const seed = 7 + n * 4, all = [...aid, ...effects]; d0 += base(c, seed, false).damage; d1 += skirmish(c, all, sec, seed).damage; t0 += base(c, seed, true).toughness; t1 += skirmish(c, all, sec, seed, true).toughness; } damage += d1 / d0 - 1; toughness += t1 / t0 - 1; }
  return { damage: (damage / classes.length) * 100, toughness: (toughness / classes.length) * 100 };
}
