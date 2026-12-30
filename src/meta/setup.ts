import { weaponKin } from '../contracts/ids';
import { cleanOwn } from './own';
import type { CharacterSave, ItemInstance, ProfileSave, WorldSave } from '../contracts/meta';
import type { EffectRef, FigureLook, PlayerSetup, StatBlock } from '../contracts/sim';
import type { AffixStat, AttributeId } from '../contracts/meta';
import { ATTRIBUTE_IDS } from '../contracts/meta';
import type { ClassId, Element, EquipSlot, RegionId } from '../contracts/ids';
import { EQUIP_SLOTS, RARITIES } from '../contracts/ids';
import { clamp } from '../core/math';
import { usedElements } from '../sim/elements';
import { Abilities, Classes, Effects, Talents } from '../sim/registry';
import { AFFIX_EFFECTS, affixDef, fitWeight } from '../data/affixes';
import { itemStats, visibleGear } from '../data/items';
import { SETS, setEffects } from '../data/legendaries';
import { pace } from '../data/pace';
import { findTrait, wornTraits } from '../data/traits';
import { COUNTER, housemates, worldFor } from './common';
import { SANCTUARY, sanctuaryPerk } from '../data/sanctuary';
import { waitFlag } from '../data/story/types';
import { questFlags } from './chapters';
import { hintFlags } from './hints';
import { topLevel, waitingRegion } from './run';
import { boardPick } from '../data/hunts/jobs';
import { markFlags } from '../data/climb';
import { CHAIN_READY, GRIT, HUNTS_READY, easeFlag } from '../data/stages';

/** Wirkung eines Attributpunkts. Das Hauptattribut der Klasse erhöht zusätzlich die Kraft. */
export const ATTRIBUTE_EFFECT = {
  primaryPower: 0.004, strengthArmor: 1.5, dexterityCrit: 0.0005, dexterityCritDamage: 0.001, dexteritySpeed: 0.0004,
  intelligenceEnergy: 1, intelligenceRegen: 0.02, intelligenceHeal: 0.002, vitalityHp: 7, vitalityRegen: 0.03,
} as const;
/** Obergrenzen der fertigen Werte. */
export const STAT_CAP = { critChance: 0.75, critDamage: 4, attackSpeed: 1.8, moveSpeed: 1.35, cdr: 0.45, lifesteal: 0.15, resist: 0.6 } as const;
export const BASE_POTIONS = 3;

/** Elemente, die dieser Charakter mit Waffe und belegten Fähigkeiten einsetzt */
export const elementsOf = (c: CharacterSave): Element[] => usedElements({ classId: c.classId, weapon: c.equipment.weapon?.weapon, abilities: c.loadout.abilities, ultimate: c.loadout.ultimate });

const pctStat = (n: number) => 1 + n;
/** Attribute aus Charakter und Ausrüstung. */
export function totalAttributes(c: CharacterSave): Record<AttributeId, number> {
  const a = { ...c.attributes }; for (const it of Object.values(c.equipment)) if (it) for (const [k, v] of itemStats(it)) if (ATTRIBUTE_IDS.includes(k as AttributeId)) a[k as AttributeId] += Math.round(v); return a;
}
function addAttributes(s: StatBlock, a: Record<AttributeId, number>, classId: ClassId) {
  const E = ATTRIBUTE_EFFECT;
  s.armor += a.strength * E.strengthArmor;
  s.critChance += a.dexterity * E.dexterityCrit; s.critDamage += a.dexterity * E.dexterityCritDamage; s.attackSpeed += a.dexterity * E.dexteritySpeed;
  s.maxEnergy += a.intelligence * E.intelligenceEnergy; s.energyRegen += a.intelligence * E.intelligenceRegen; s.healPower += a.intelligence * E.intelligenceHeal;
  s.maxHp += a.vitality * E.vitalityHp; s.hpRegen += a.vitality * E.vitalityRegen;
  s.power *= pctStat(a[Classes.get(classId).primary] * E.primaryPower);
}
function addItemStat(s: StatBlock, stat: AffixStat, v: number) {
  if (stat.startsWith('elem_')) { s.elem[stat.slice(5) as Element] += v; return; }
  switch (stat) {
    case 'moveSpeed': s.moveSpeed *= 1 + v; break;
    case 'attackSpeed': case 'power': case 'armor': case 'maxHp': case 'maxEnergy': case 'hpRegen': case 'energyRegen': case 'critChance': case 'critDamage': case 'cdr': case 'healPower': case 'lifesteal': case 'resist': s[stat] += v; break;
    default: break; // Attribute laufen über addAttributes
  }
}

/** Effekte aus Talenten, legendären Gegenständen, Sets und Prägungen. Doppelt getragene Legendäre zählen nur mit dem höchsten Wert. */
export function collectEffects(c: CharacterSave): EffectRef[] {
  const out: EffectRef[] = [], items = Object.values(c.equipment), best = new Map<string, number>();
  for (const id in c.talents) { const t = Talents.find(id), r = c.talents[id]!; if (t && r > 0) out.push(...t.effects(Math.min(r, t.maxRank))); }
  for (const it of items) if (it?.legendary) best.set(it.legendary.id, Math.max(best.get(it.legendary.id) ?? 0, it.legendary.value));
  for (const [id, value] of best) out.push({ id, value });
  if (AFFIX_EFFECTS.size) { const own = new Map<string, number>(); for (const it of items) if (it) for (const [stat, v] of itemStats(it)) { const k = AFFIX_EFFECTS.get(stat); if (k !== undefined) own.set(stat, (own.get(stat) ?? 0) + v * k); } for (const [id, value] of own) out.push({ id, value }); }
  out.push(...setEffects(items), ...wornTraits(items)); return out;
}
/** Geschichts-Flags für NPC-Dialoge und Fundstücke; Zählwerke der Ziele (n_…) bleiben außen vor. */
const storyFlags = (p: WorldSave, c: CharacterSave, top: number): string[] => { const wait = waitingRegion(p, top); return [...Object.keys(p.story.flags).filter((f) => !f.startsWith(COUNTER)), ...(wait ? [waitFlag(wait.id)] : []), ...questFlags(p), ...(CHAIN_READY ? markFlags(p.story.climb?.best ?? 0) : []), ...hintFlags(p, c), ...(Object.keys(GRIT) as RegionId[]).filter((r) => p.story.flags[`${COUNTER}failed_${r}`]).map(easeFlag)]; };
const tierOf = (it?: ItemInstance) => Math.max(0, RARITIES.indexOf(it?.rarity ?? 'common'));

/** So viele Level wiegt es auf, wenn alle Eigenschaften zum Helden passen */
const FIT_WORTH = 8;
/** So viele Level wiegt eine Seltenheit auf; ab Legendär zählt die besondere Wirkung mit */
const TIER_WORTH = [0, 3, 6, 10, 20, 30];
/** Was der Ausrüstung am meisten fehlt: der schwächste Platz (nach Level, Seltenheit und passenden Eigenschaften, leere zuerst), die Prägungen, auf die sie baut, und die fehlenden Teile aller Sets, von denen schon eines da ist. */
export function wantsOf(c: CharacterSave): NonNullable<PlayerSetup['wants']> {
  const used = elementsOf(c), worth = (s: EquipSlot) => { const it = c.equipment[s]; return it ? it.itemLevel + TIER_WORTH[tierOf(it)]! + FIT_WORTH * (it.affixes.length ? it.affixes.filter((a) => fitWeight(affixDef(a.stat), c.classId, used) >= affixDef(a.stat).weight * 2).length / it.affixes.length : 0) : -1; }, weak = EQUIP_SLOTS.reduce((a, b) => (worth(b) < worth(a) ? b : a));
  const own = new Set<string>(), begun = new Set<string>(), note = (i: ItemInstance | undefined) => { if (i?.setId) { own.add(`${i.setId}:${i.slot}`); begun.add(i.setId); } }; for (const s of EQUIP_SLOTS) note(c.equipment[s]); for (const i of c.inventory) note(i);
  const pieces = begun.size ? SETS.filter((s) => begun.has(s.id)).flatMap((s) => s.pieces.map((x) => `${s.id}:${x.slot}`)).filter((k) => !own.has(k)) : [];
  const special = (s: EquipSlot) => tierOf(c.equipment[s]) >= RARITIES.indexOf('legendary'), plain = EQUIP_SLOTS.filter((s) => !special(s)).map((s) => (s === 'ring1' || s === 'ring2' ? 'ring' as const : s)).filter((s, i, l) => l.indexOf(s) === i);
  const traits = wornTraits(Object.values(c.equipment)).filter((t) => t.value < (findTrait(t.id)?.cap ?? 0) * 0.98).map((t) => t.id); // was schon am Deckel ist, bringt nichts mehr
  return { slot: weak === 'ring1' || weak === 'ring2' ? 'ring' : weak, pieces, traits, plain };
}
/** Aussehen der Figur: jedes getragene Teil mit eigener Gestalt, dazu die Seltenheit von Brust und Waffe. Dieselbe Rechnung für Welt und Fenster. */
export function lookOf(c: CharacterSave): FigureLook {
  const w = c.equipment.weapon, weapon = w?.weapon ?? Classes.get(c.classId).weapons[0]!.type, gear = visibleGear((slot) => c.equipment[slot]?.baseId, c.classId, weapon);
  return { weapon: weaponKin(weapon), armorTier: tierOf(c.equipment.chest), weaponTier: tierOf(w), tint: c.tint, ...(gear ? { gear } : {}) };
}

/** Berechnet aus dem Spielstand alles, was die Simulation braucht. Reihenfolge: Klasse → Ausrüstung → Attribute → Heiligtum → Grenzen. `bare`: nur Werte und Wirkungen, ohne Geschichte und Bedarf; beim Vergleichen vieler Stücke kostet das sonst die meiste Zeit. */
export function buildSetup(profile: ProfileSave, c: CharacterSave, bare = false): PlayerSetup {
  const p = worldFor(profile, c); // auch wer gerade nicht der aktive ist, bringt seine eigene Welt mit
  const cls = Classes.get(c.classId), s = structuredClone(cls.base), n = c.level - 1;
  s.maxHp += (cls.perLevel.maxHp ?? 0) * n; s.maxEnergy += (cls.perLevel.maxEnergy ?? 0) * n; s.power += (cls.perLevel.power ?? 0) * n; s.armor += (cls.perLevel.armor ?? 0) * n;
  const baseMove = s.moveSpeed;
  for (const it of Object.values(c.equipment)) if (it) for (const [stat, v] of itemStats(it)) addItemStat(s, stat, v);
  addAttributes(s, totalAttributes(c), c.classId);
  for (const d of SANCTUARY) { const r = Math.min(p.hub.sanctuary[d.id] ?? 0, d.maxRank); if (r > 0) d.stats?.(s, r); }
  s.maxHp = Math.round(s.maxHp); s.maxEnergy = Math.round(s.maxEnergy); s.critChance = clamp(s.critChance, 0, STAT_CAP.critChance); s.critDamage = Math.min(s.critDamage, STAT_CAP.critDamage);
  s.attackSpeed = Math.min(s.attackSpeed, STAT_CAP.attackSpeed); s.moveSpeed = Math.min(s.moveSpeed, baseMove * STAT_CAP.moveSpeed); s.cdr = clamp(s.cdr, 0, STAT_CAP.cdr);
  s.lifesteal = clamp(s.lifesteal, 0, STAT_CAP.lifesteal); s.resist = clamp(s.resist, 0, STAT_CAP.resist);
  const w = c.equipment.weapon, weapon = w?.weapon ?? cls.weapons[0]!.type, special = c.loadout.special;
  return {
    name: c.name, classId: c.classId, level: c.level, weapon, stats: s, abilities: [...c.loadout.abilities], ultimate: c.loadout.ultimate, effects: collectEffects(c),
    potions: BASE_POTIONS + sanctuaryPerk(p.hub.sanctuary, 'potions'), special: special && Abilities.find(special) ? special : null,
    look: lookOf(c),
    luck: sanctuaryPerk(p.hub.sanctuary, 'luck'), goldFind: sanctuaryPerk(p.hub.sanctuary, 'gold'), pity: c.pity ?? 0, ...(pace().chapters && !bare ? { wants: wantsOf(c) } : {}), story: bare ? [] : storyFlags(p, c, topLevel(housemates(profile, c))), ...(HUNTS_READY && p.story.board ? { board: boardPick(p.story.board) } : {}), ...(cleanOwn(p.story.own) ? { own: cleanOwn(p.story.own) } : {}),
  };
}
/** Werte wie im Lauf: Setup plus reine Zahlen-Effekte (Talente, Sets, Legendäre). */
export function finalStats(setup: PlayerSetup): StatBlock {
  const s = structuredClone(setup.stats), sum = new Map<string, number>(); for (const e of setup.effects) sum.set(e.id, (sum.get(e.id) ?? 0) + e.value);
  for (const [id, v] of sum) Effects.find(id)?.stats?.(s, v); return s;
}
