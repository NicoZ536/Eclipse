/** Einfacher Bot für Balancemessungen: nutzt Fähigkeiten, sobald bereit, greift sonst an und hält Abstand passend zur Waffe. */
import type { Actor, EffectRef, SimEvent } from '../src/contracts/sim';
import type { ClassId, WeaponType } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { Abilities, Classes } from '../src/sim/registry';
import { canCast } from '../src/sim/combat/actions';
import { arena, foe, input, setupFor } from './combat.kit';

const SLOT = [BTN.a1, BTN.a2, BTN.a3, BTN.a4];
export function drive(w: World, p: Actor, o: { abilities?: boolean; ult?: boolean } = {}) {
  const t = w.nearest(p.x, p.z, 40, (b) => b.team === 'foes');
  if (!t || p.downed || p.dead) {
    input(w, p.id, {});
    return;
  }
  const su = p.setup!,
    wp = Classes.get(su.classId).weapons.find((x) => x.type === su.weapon)!,
    reach = Abilities.get(wp.light).range,
    d = Math.hypot(t.x - p.x, t.z - p.z),
    want = Math.min(reach * 0.8, 7) + t.radius;
  const dir = Math.atan2(t.x - p.x, t.z - p.z),
    mv = d > want + 0.3 ? 1 : d < want * 0.5 && reach > 5 ? -0.8 : 0;
  let b = 0;
  // Jeden zweiten Tick drücken: Die Simulation wertet Flanken, der Eingabepuffer wartet das Ende der laufenden Aktion ab.
  if ((w.state.tick % 2 === 0 && !p.mem.buf?.length) || (w.state.tick % 2 === 0 && p.mem.buf === 'light')) {
    if (o.ult !== false && canCast(w, p, Abilities.get(su.ultimate)) === 'ok' && d < 6) b = BTN.ult;
    else if (o.abilities !== false) {
      const i = su.abilities.findIndex((id) => {
        const a = Abilities.get(id);
        return canCast(w, p, a) === 'ok' && d <= Math.max(a.range, 2.5) + t.radius;
      });
      if (i >= 0) b = SLOT[i]!;
    }
    if (!b && p.stamina > 70 && d < reach) b = BTN.heavy;
  }
  if (!b && d < reach + 1) b = BTN.attack;
  input(w, p.id, { mx: Math.sin(dir) * mv, mz: Math.cos(dir) * mv, aimX: t.x, aimZ: t.z, targetId: t.id, buttons: b });
}
export interface Setup {
  cls: ClassId;
  weapon?: WeaponType;
  abilities?: [string, string, string, string];
  ultimate?: string;
  effects?: EffectRef[];
}
/** Kraft-normierter Schaden pro Sekunde (1 = einmal `power` je Sekunde) gegen `n` reglose Gegner. */
export function dps(s: Setup, n: number, sec = 60, o: Parameters<typeof drive>[2] = {}, seed = 7) {
  const { w, p } = arena(s.cls, { weapon: s.weapon, effects: s.effects, seed });
  if (s.abilities) p.setup!.abilities = s.abilities;
  if (s.ultimate) p.setup!.ultimate = s.ultimate;
  for (let i = 0; i < n; i++) foe(w, p, 3 + (i % 2) * 1.6, (i - (n - 1) / 2) * 1.5, 1e7);
  for (let i = 0; i < sec * 60; i++) {
    drive(w, p, o);
    w.step();
    w.drain();
  }
  return w.lootOf(p.id).damage / setupFor(s.cls).stats.power / sec;
}
/** Zwei Bots gegen drei reglose Gegner. Liefert Gesamtschaden und Zahl der Synergien. */
export function duo(a: Setup, b: Setup, synergies: boolean, sec = 60, seed = 7) {
  const off: EffectRef[] = synergies ? [] : [{ id: 'syn_all', value: -100 }];
  const { w, p } = arena(a.cls, { weapon: a.weapon, effects: [...(a.effects ?? []), ...off], seed });
  const su = setupFor(b.cls),
    q = w.addPlayer({ ...su, weapon: b.weapon ?? su.weapon, abilities: b.abilities ?? su.abilities, effects: [...(b.effects ?? []), ...off] });
  if (a.abilities) p.setup!.abilities = a.abilities;
  for (let i = 0; i < 3; i++) foe(w, p, 3 + (i % 2) * 1.6, (i - 1) * 1.6, 1e7);
  const count: Record<string, number> = {};
  for (let i = 0; i < sec * 60; i++) {
    drive(w, p);
    drive(w, q);
    w.step();
    for (const e of w.drain() as SimEvent[]) if (e.type === 'synergy') count[e.id] = (count[e.id] ?? 0) + 1;
  }
  return { damage: w.lootOf(p.id).damage + w.lootOf(q.id).damage, count };
}
