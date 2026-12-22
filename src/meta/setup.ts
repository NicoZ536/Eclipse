import type { CharacterSave, ProfileSave } from '../contracts/meta';
import type { EffectRef, PlayerSetup } from '../contracts/sim';
import { Classes, Talents } from '../sim/registry';
import { RARITIES } from '../contracts/ids';

/** Berechnet aus dem Spielstand alles, was die Simulation braucht. Paket „Fortschritt & Beute“ baut dies aus. */
export function buildSetup(p: ProfileSave, c: CharacterSave): PlayerSetup {
  const cls = Classes.get(c.classId), stats = structuredClone(cls.base), n = c.level - 1;
  for (const k in cls.perLevel) (stats as any)[k] += (cls.perLevel as any)[k] * n;
  stats.power *= 1 + c.attributes[cls.primary] * 0.01; stats.maxHp += c.attributes.vitality * 6;
  const effects: EffectRef[] = []; for (const id in c.talents) { const t = Talents.find(id); if (t && c.talents[id]) effects.push(...t.effects(c.talents[id]!)); }
  for (const it of Object.values(c.equipment)) if (it?.legendary) effects.push(it.legendary);
  const w = c.equipment.weapon, tier = (r?: string) => Math.max(0, RARITIES.indexOf((r ?? 'common') as any));
  return { name: c.name, classId: c.classId, level: c.level, weapon: w?.weapon ?? cls.weapons[0]!.type, stats, abilities: c.loadout.abilities, ultimate: c.loadout.ultimate, effects, potions: 3, special: c.loadout.special, look: { weapon: w?.weapon ?? cls.weapons[0]!.type, armorTier: tier(c.equipment.chest?.rarity), weaponTier: tier(w?.rarity), tint: c.tint } };
}
