/** Erzeugt Gegenstände. Rein und deterministisch über den übergebenen Zufall – nutzbar in Simulation, Schmiede und Handel. */
import type { Rng } from '../../core/rng';
import type { ClassId, DoorId, Element, Rarity, WeaponType } from '../../contracts/ids';
import { RARITIES } from '../../contracts/ids';
import type { AffixStat, ItemInstance, ItemSlotType } from '../../contracts/meta';
import { pace } from '../pace';
import { rollTraits } from '../traits';
import { AFFIXES, affixWeight, fitWeight, roundStat, statUnit } from '../affixes';
import { LEGENDARIES, type LegendarySpec } from '../legendaryIds';
import { LEGENDARY_CLASSES, SETS, type SetDef } from '../legendaries';
import { ITEM_BASES, TIER_LEVEL, findBase, type ItemBase } from './bases';
import { itemName } from './names';
import { SOURCE_PULL, type Source } from './sources';

/** Gewicht und Mindestlevel ab `epic` setzt das Tempo (data/pace.ts). */
export interface RarityDef {
  /** Grundgewicht beim Würfeln */ weight: number; /** wie stark Fundglück wirkt (Exponent) */ luck: number;
  affixes: [number, number]; /** Wertebereich als Faktor der Einheitsgröße */ quality: [number, number]; /** Faktor auf Grundwerte */ base: number; minLevel: number;
}
/** Würfelbereich legendärer Stärken als Faktor des Standardwerts; gilt auch beim Laden gefundener Stücke */
export const LEGENDARY_ROLL: [number, number] = [0.9, 1.15];
export const RARITY_DEF: Record<Rarity, RarityDef> = {
  common: { weight: 500, luck: 0, affixes: [0, 0], quality: [0.8, 1], base: 1, minLevel: 1 },
  uncommon: { weight: 330, luck: 0.4, affixes: [1, 2], quality: [0.75, 1], base: 1.05, minLevel: 1 },
  rare: { weight: 135, luck: 0.9, affixes: [2, 3], quality: [0.8, 1.1], base: 1.12, minLevel: 1 },
  epic: { get weight() { return pace().rarity.epic.weight; }, luck: 1.3, affixes: [3, 4], quality: [0.9, 1.2], base: 1.2, get minLevel() { return pace().rarity.epic.minLevel; } },
  legendary: { get weight() { return pace().rarity.legendary.weight; }, luck: 1.6, affixes: [4, 4], quality: [1, 1.3], base: 1.3, get minLevel() { return pace().rarity.legendary.minLevel; } },
  mythic: { get weight() { return pace().rarity.mythic.weight; }, luck: 2, affixes: [5, 5], quality: [1.2, 1.45], base: 1.42, get minLevel() { return pace().rarity.mythic.minLevel; } },
};
export const rank = (r: Rarity): number => RARITIES.indexOf(r);
export const MAX_ITEM_LEVEL = 50;

/** Würfelt eine Seltenheit. `luck` 0 = normal; `min`/`max` begrenzen das Ergebnis, soweit das Level es zulässt. */
export function rollRarity(rng: Rng, o: { itemLevel: number; luck?: number; min?: Rarity; max?: Rarity }): Rarity {
  const lo = o.min ? rank(o.min) : 0, hi = o.max ? rank(o.max) : RARITIES.length - 1, luck = 1 + Math.max(0, o.luck ?? 0);
  const list = RARITIES.filter((r, i) => i >= lo && i <= hi && (i === lo || o.itemLevel >= RARITY_DEF[r].minLevel)).map((v) => ({ v, w: RARITY_DEF[v].weight * luck ** RARITY_DEF[v].luck }));
  return list.length ? rng.weighted(list) : RARITIES[lo]!;
}

export interface GenerateOpts {
  itemLevel: number; /** für diese Klasse passend */ classId: ClassId;
  slot?: ItemSlotType; weapon?: WeaponType; rarity?: Rarity; luck?: number; min?: Rarity; max?: Rarity;
  /** bestimmter legendärer Effekt */ legendary?: string; /** bestimmtes Set */ set?: string;
  /** fehlende Teile begonnener Sets als `set:platz`: Sie fallen bevorzugt */ begun?: readonly string[];
  /** Plätze, an denen der Held noch keine besondere Wirkung trägt: Einzelstücke und Set-Teile suchen sich meist einen davon */ plain?: readonly ItemSlotType[];
  /** gezielter Fund: nur passende Eigenschaften, und bevorzugt diese Prägungen */ fit?: readonly string[];
  /** dieser Waffentyp erscheint bevorzugt */ prefer?: WeaponType; /** Elemente, die der Held einsetzt: Elementwerte richten sich danach */ elements?: readonly Element[];
  /** Fundorte, die hier zutreffen (Gebiet, Boss, Truhe …). Ohne Angabe gibt es nur, was überall fällt. */ at?: readonly Source[];
  /** Legendäres nur von diesen Fundorten: ein Einzelstück oder Set-Teil, das es sonst nirgends gibt */ own?: boolean;
  /** hinter dieser Tür: Legendäres ist meist das Stück ihres Wärters */ door?: DoorId;
}

const SLOT_WEIGHT: { v: ItemSlotType; w: number }[] = [
  { v: 'weapon', w: 1.5 }, { v: 'offhand', w: 1 }, { v: 'helm', w: 1 }, { v: 'chest', w: 1 }, { v: 'gloves', w: 1 }, { v: 'legs', w: 1 }, { v: 'boots', w: 1 }, { v: 'amulet', w: 0.9 }, { v: 'ring', w: 1.4 },
];
const hex = (rng: Rng) => Math.floor(rng.next() * 0x100000000).toString(16).padStart(8, '0');

/** Rüstung, die zur Klasse passt, fällt häufiger; die anderen Gewichte bleiben eine Wahl */
const CLASS_WEIGHT: Record<ClassId, NonNullable<ItemBase['weight']>> = { guardian: 'heavy', shade: 'light', arcanist: 'cloth', soulcaller: 'cloth' };
/** Zug eines Stücks an diesen Fundorten: 1 = überall zu haben, 0 = gibt es hier nicht */
const pull = (from: Source | undefined, at: GenerateOpts['at']): number => (!from ? 1 : at?.includes(from) ? SOURCE_PULL[from] : 0);
/** Grundwerte auf ein Element, das der Held nicht einsetzt, machen ein Stück für ihn selten sinnvoll */
const suits = (b: ItemBase, o: GenerateOpts): number => { const e = o.elements?.length ? b.stats.filter((s) => s.stat.startsWith('elem_')) : []; return e.length && !e.some((s) => o.elements!.includes(s.stat.slice(5) as Element)) ? 0.25 : 1; };
/** Grundformen, die infrage kommen. Auch für die Vorschau in der Schmiede. Vom überall verfügbaren Bestand zählt nur die beste Güteklasse, Örtliches bleibt immer möglich. */
export function basePool(slot: ItemSlotType, o: Pick<GenerateOpts, 'itemLevel' | 'classId' | 'weapon' | 'at'>, weight?: ItemBase['weight']): ItemBase[] {
  const level = Math.max(TIER_LEVEL[0], o.itemLevel);
  const open = ITEM_BASES.filter((b) => b.slot === slot && !b.unique && (!b.classId || b.classId === o.classId) && b.minLevel <= level && pull(b.from, o.at) > 0), best = Math.max(...open.map((b) => (b.from ? 0 : b.tier))), fits = open.filter((b) => b.from || b.tier === best);
  const narrowed = fits.filter((b) => (!o.weapon || !b.weapon || b.weapon === o.weapon) && (!weight || b.weight === weight));
  return narrowed.length ? narrowed : fits;
}
/** Wahl der Grundform mit genau einem Wurf */
function pickBase(rng: Rng, slot: ItemSlotType, o: GenerateOpts, weight?: ItemBase['weight'], own?: string): ItemBase {
  if (own) { const b = findBase(own); if (!b) throw new Error(`Grundform unbekannt: ${own}`); rng.next(); return b; } // der Zufallsstrom bleibt bei festen Formen derselbe
  const fits = basePool(slot, o, weight); return rng.weighted(fits.map((v) => ({ v, w: pull(v.from, o.at) * suits(v, o) * (o.prefer && v.weapon === o.prefer ? 5 : v.weight === CLASS_WEIGHT[o.classId] ? (v.favors && v.favors !== o.classId ? 1.25 : 2.5) : 1) })));
}
/** Würfelt ein Affix, das auf den Slot passt und noch nicht vorhanden ist. */
export function rollAffix(rng: Rng, slot: ItemSlotType, itemLevel: number, rarity: Rarity, classId: ClassId, taken: readonly AffixStat[], used?: readonly Element[], fit = false): { stat: AffixStat; value: number } | null {
  const pool = AFFIXES.filter((a) => a.slots.includes(slot) && !taken.includes(a.stat)); if (!pool.length) return null;
  const a = rng.weighted(pool.map((v) => ({ v, w: (fit ? fitWeight : affixWeight)(v, classId, used) }))), [lo, hi] = RARITY_DEF[rarity].quality;
  return { stat: a.stat, value: roundStat(a.stat, statUnit(a.stat, itemLevel) * rng.range(lo, hi)) };
}
/** Möglicher Wertebereich eines Affixes (für Tooltips und Prüfungen). */
export function affixRange(stat: AffixStat, itemLevel: number, rarity: Rarity): [number, number] {
  const u = statUnit(stat, itemLevel), [lo, hi] = RARITY_DEF[rarity].quality; return [roundStat(stat, u * lo), roundStat(stat, u * hi)];
}

/** So oft geht ein Einzelstück an einen Platz ohne besondere Wirkung, statt überallhin */
const PLAIN_SHARE = 0.85;
/** Anteil der Set-Teile an legendären Funden, sofern der Slot eines kennt */
const SET_SHARE = 0.35, /** dasselbe, wenn ein Teil eines begonnenen Sets hierher passt, und dessen Vorrang vor anderen Sets */ BEGUN_SHARE = 0.65, BEGUN_PULL = 6;
/** So oft ist ein legendärer Fund hinter einer vereisten Tür das Stück ihres Wärters; gewürfelt wird nur dort */
const WARDEN_SHARE = 0.6;

export function generateItem(rng: Rng, o: GenerateOpts): ItemInstance {
  const itemLevel = Math.max(1, Math.min(MAX_ITEM_LEVEL, Math.round(o.itemLevel)));
  const spec = o.legendary ? LEGENDARIES.find((l) => l.id === o.legendary) : undefined, wantSet = o.set ? SETS.find((s) => s.id === o.set) : undefined;
  if (o.legendary && !spec) throw new Error(`Legendärer Gegenstand unbekannt: ${o.legendary}`);
  let rarity: Rarity = spec ? (spec.mythic ? 'mythic' : 'legendary') : wantSet ? 'legendary' : o.rarity ?? rollRarity(rng, { itemLevel, luck: o.luck, min: o.min, max: o.max });
  let slot: ItemSlotType = spec?.slot ?? o.slot ?? (o.weapon ? 'weapon' : wantSet ? rng.pick(wantSet.pieces).slot : rng.weighted(SLOT_WEIGHT));

  let unique: LegendarySpec | undefined = spec, set: SetDef | undefined = wantSet?.pieces.some((p) => p.slot === slot) ? wantSet : undefined;
  const keep = o.door && !unique && !set && rarity === 'legendary' ? LEGENDARIES.find((l) => l.door === o.door && pull(l.from, o.at) > 0 && (!o.slot || l.slot === o.slot) && !o.weapon && (l.classes?.includes(o.classId) ?? true) && (findBase(l.base!)?.minLevel ?? 1) <= itemLevel) : undefined;
  if (keep && rng.chance(WARDEN_SHARE)) { unique = keep; slot = keep.slot; }
  if (o.own && !unique && !set && rarity === 'legendary') {
    const mine = (from: Source | undefined) => !!from && pull(from, o.at) > 0, open = (s: ItemSlotType) => (o.plain?.includes(s) ? 3 : 1), local: { v: { slot: ItemSlotType; l?: LegendarySpec; s?: SetDef }; w: number }[] = [
      ...LEGENDARIES.filter((l) => !l.mythic && mine(l.from) && (LEGENDARY_CLASSES[l.id]?.includes(o.classId) ?? true) && (l.base ? findBase(l.base)?.minLevel ?? 1 : 1) <= itemLevel).map((l) => ({ v: { slot: l.slot, l }, w: 2 * open(l.slot) })),
      ...SETS.filter((s) => mine(s.from)).flatMap((s) => s.pieces.map((q) => ({ v: { slot: q.slot, s }, w: open(q.slot) * (o.begun?.includes(`${s.id}:${q.slot}`) ? 2 : 1) })))];
    if (local.length) { const got = rng.weighted(local); slot = got.slot; unique = got.l; set = got.s; }
  }
  if (!unique && !set && rank(rarity) >= rank('legendary')) {
    if (o.plain?.length && !o.slot && !o.weapon && rng.chance(PLAIN_SHARE)) slot = rng.weighted(SLOT_WEIGHT.filter((x) => o.plain!.includes(x.v)));
    let mythic = rarity === 'mythic'; const here = (from: Source | undefined, base: string | undefined) => pull(from, o.at) * (base && (findBase(base)?.minLevel ?? 1) > itemLevel ? 0 : 1);
    const specs = (s?: ItemSlotType) => LEGENDARIES.filter((l) => !!l.mythic === mythic && (!s || l.slot === s) && (LEGENDARY_CLASSES[l.id]?.includes(o.classId) ?? true) && here(l.from, l.base) > 0 && (!o.weapon || !l.base || (findBase(l.base)?.weapon ?? o.weapon) === o.weapon));
    let options = specs(slot);
    if (mythic && !options.length && o.slot) { mythic = false; rarity = 'legendary'; options = specs(slot); } // kein mythisches Stück für diesen Platz: lieber eines mit Wirkung als keines
    if (!options.length && !o.slot) { options = specs(); slot = rng.pick(options).slot; options = specs(slot); }
    const sets = mythic ? [] : SETS.filter((s) => here(s.from, undefined) > 0 && s.pieces.some((p) => p.slot === slot));
    const begun = (s: SetDef) => !!o.begun?.includes(`${s.id}:${slot}`);
    if (sets.length && (!options.length || rng.chance(sets.some(begun) ? BEGUN_SHARE : SET_SHARE))) set = rng.weighted(sets.map((v) => ({ v, w: here(v.from, undefined) * (begun(v) ? BEGUN_PULL : 1) }))); else if (options.length) unique = rng.weighted(options.map((v) => ({ v, w: here(v.from, v.base) })));
  }

  const piece = set?.pieces.find((p) => p.slot === slot), base = pickBase(rng, slot, { ...o, itemLevel }, piece?.weight, unique?.base ?? piece?.base), def = RARITY_DEF[rarity];
  const affixes: ItemInstance['affixes'] = [];
  for (let n = rng.int(def.affixes[0], def.affixes[1]); n > 0; n--) { const a = rollAffix(rng, slot, itemLevel, rarity, o.classId, affixes.map((x) => x.stat), o.elements, !!o.fit); if (a) affixes.push(a); }
  const item: ItemInstance = {
    uid: `i${hex(rng)}${hex(rng)}`, baseId: base.id, name: '', slot, rarity, itemLevel, classId: base.classId,
    base: base.stats.map(({ stat, k }) => ({ stat, value: roundStat(stat, statUnit(stat, itemLevel, slot === 'weapon') * k * def.base * rng.range(0.94, 1.06)) })),
    affixes, legendary: unique ? { id: unique.id, value: Math.round(unique.value * rng.range(...LEGENDARY_ROLL)) } : null, upgrade: 0, locked: false, isNew: true,
  };
  item.name = unique?.item ?? piece?.name ?? itemName(rng, base, rarity, affixes.map((a) => a.stat));
  if (base.weapon) item.weapon = base.weapon; if (set) item.setId = set.id;
  const traits = rollTraits(item, { classId: o.classId, elements: o.elements, style: o.fit }); if (traits.length) item.traits = traits; // aus der Kennung gewürfelt, der Zufallsstrom läuft weiter wie zuvor
  return item;
}

export const MAX_UPGRADE = 10;
/** Schmiedestufen stärken Grundwerte deutlich, Affixe leicht. */
export const upgradeFactor = (upgrade: number, kind: 'base' | 'affix'): number => 1 + upgrade * (kind === 'base' ? 0.05 : 0.02);
/** Wirksame Werte eines Gegenstands inklusive Schmiedestufe. */
export function itemStats(it: ItemInstance): Map<AffixStat, number> {
  const m = new Map<AffixStat, number>(), add = (l: ItemInstance['base'], f: number) => { for (const { stat, value } of l) m.set(stat, (m.get(stat) ?? 0) + value * f); };
  add(it.base, upgradeFactor(it.upgrade, 'base')); add(it.affixes, upgradeFactor(it.upgrade, 'affix')); return m;
}
