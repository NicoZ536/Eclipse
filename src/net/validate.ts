import type { ClassId, WeaponType } from '../contracts/ids';
import { CLASS_WEAPONS, weaponKin } from '../contracts/ids';
import type { PlayerInput, PlayerSetup, StatBlock } from '../contracts/sim';
import { Abilities, Classes, Effects } from '../sim/registry';
import { ITEM_SLOT_TYPES, visibleGear } from '../data/items';
import { findTrait } from '../data/traits';
import { clamp, hypot } from '../core/math';
import { boardPick } from '../data/hunts/jobs';
import { cleanOwn } from '../meta/own';

const num = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d);
export const MAX_LEVEL = 30;

/**
 * Prüft und begrenzt den Charakter eines Mitspielers. Der Host rechnet, daher sind Leben, Schaden und Treffer nicht fälschbar;
 * hier werden nur offensichtlich unmögliche Werte abgefangen. Wirft bei unbrauchbaren Daten.
 */
export function sanitizeSetup(raw: any): PlayerSetup {
  if (!raw || typeof raw !== 'object') throw new Error('Charakterdaten fehlen');
  const cls = Classes.find(String(raw.classId)); if (!cls) throw new Error('Unbekannte Klasse');
  const id = cls.id as ClassId, level = Math.round(num(raw.level, 1, MAX_LEVEL, 1)), b = cls.base, r = raw.stats ?? {}, k = level / MAX_LEVEL;
  const weapon = (CLASS_WEAPONS[id].includes(raw.weapon) ? raw.weapon : CLASS_WEAPONS[id][0]) as WeaponType;
  const cap = (base: number, factor: number, floor: number) => base * (floor + factor * k); // Luft für beste Ausrüstung je Stufe
  const elem = { ...b.elem }; for (const e in elem) (elem as any)[e] = num(r.elem?.[e], 0, 2, 0);
  const stats: StatBlock = {
    maxHp: num(r.maxHp, 1, cap(b.maxHp, 22, 6), b.maxHp), maxEnergy: num(r.maxEnergy, 1, 1200, b.maxEnergy), maxStamina: num(r.maxStamina, 1, 300, b.maxStamina), hpRegen: num(r.hpRegen, 0, 60, b.hpRegen), energyRegen: num(r.energyRegen, 0, 60, b.energyRegen), staminaRegen: num(r.staminaRegen, 0, 100, b.staminaRegen),
    power: num(r.power, 0, cap(b.power, 40, 5), b.power), armor: num(r.armor, 0, 5000, b.armor), critChance: num(r.critChance, 0, 1, b.critChance), critDamage: num(r.critDamage, 1, 6, b.critDamage), attackSpeed: num(r.attackSpeed, 0.5, 2.5, b.attackSpeed), moveSpeed: num(r.moveSpeed, 1, b.moveSpeed * 1.6, b.moveSpeed), cdr: num(r.cdr, 0, 0.5, 0), healPower: num(r.healPower, 0, 4, 1), lifesteal: num(r.lifesteal, 0, 0.3, 0), elem, resist: num(r.resist, 0, 0.75, 0),
  };
  const own = new Set([...cls.abilities.filter((a) => a.level <= level).map((a) => a.id), ...cls.startAbilities]), abilities = cls.startAbilities.map((d, i) => { const a = raw.abilities?.[i]; return typeof a === 'string' && own.has(a) ? a : d; }) as PlayerSetup['abilities'];
  const ultimate = cls.ultimates.some((u) => u.id === raw.ultimate && u.level <= level) ? raw.ultimate : cls.ultimate;
  const effects = (Array.isArray(raw.effects) ? raw.effects : []).slice(0, 160).filter((e: any) => typeof e?.id === 'string' && Effects.find(e.id)).map((e: any) => ({ id: e.id as string, value: num(e.value, -1000, 1000, 0) }));
  const wants = raw.wants && typeof raw.wants === 'object' ? { slot: ITEM_SLOT_TYPES.includes(raw.wants.slot) ? raw.wants.slot : null, pieces: (Array.isArray(raw.wants.pieces) ? raw.wants.pieces : []).filter((f: unknown) => typeof f === 'string' && /^\w{1,48}:\w{1,12}$/.test(f)).slice(0, 100), ...(Array.isArray(raw.wants.traits) ? { traits: raw.wants.traits.filter((f: unknown) => !!findTrait(f)).slice(0, 100) } : {}), ...(Array.isArray(raw.wants.plain) ? { plain: raw.wants.plain.filter((f: any) => ITEM_SLOT_TYPES.includes(f)).slice(0, 9) } : {}) } : null;
  const special = typeof raw.special === 'string' && Abilities.find(raw.special)?.slot === 'special' ? raw.special : null, l = raw.look ?? {}, gear = visibleGear((slot) => l.gear?.[slot], id, weapon);
  return { name: String(raw.name ?? 'Wanderer').replace(/[<>&"]/g, '').slice(0, 16) || 'Wanderer', classId: id, level, weapon, stats, abilities, ultimate, effects, potions: Math.round(num(raw.potions, 0, 8, 3)), special, luck: num(raw.luck, 0, 2, 0), goldFind: num(raw.goldFind, 0, 2, 0), pity: Math.round(num(raw.pity, 0, 1000, 0)), ...(wants ? { wants } : {}),
    ...(raw.board && typeof raw.board === 'object' ? { board: boardPick(raw.board) } : {}),
    ...(cleanOwn(raw.own) ? { own: cleanOwn(raw.own) } : {}),
    story: (Array.isArray(raw.story) ? raw.story : []).filter((f: unknown) => typeof f === 'string' && /^[\w-]{1,48}$/.test(f)).slice(0, 400),
    look: { weapon: weaponKin(weapon), armorTier: Math.round(num(l.armorTier, 0, 5, 0)), weaponTier: Math.round(num(l.weaponTier, 0, 5, 0)), tint: /^#[0-9a-f]{6}$/i.test(l.tint) ? l.tint : cls.color, ...(gear ? { gear } : {}) } };
}
export function sanitizeInput(i: PlayerInput, x: number, z: number): PlayerInput {
  const l = hypot(i.mx, i.mz), k = l > 1 ? 1 / l : 1, f = (v: number, d: number) => (Number.isFinite(v) ? v : d);
  return { seq: i.seq, mx: f(i.mx * k, 0), mz: f(i.mz * k, 0), aimX: clamp(f(i.aimX, x), x - 60, x + 60), aimZ: clamp(f(i.aimZ, z), z - 60, z + 60), buttons: i.buttons & 0x7fff, targetId: i.targetId };
}
