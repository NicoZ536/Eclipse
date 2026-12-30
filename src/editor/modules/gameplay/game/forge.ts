import type { ClassId, Rarity } from '../../../../contracts/ids';
import { RARITIES, RARITY_NAME } from '../../../../contracts/ids';
import type { AffixStat, CharacterSave, ItemInstance, ItemSlotType } from '../../../../contracts/meta';
import { Rng } from '../../../../core/rng';
import { AFFIXES, affixDef, formatValue, roundStat, statUnit } from '../../../../data/affixes';
import { ITEM_BASES, MAX_ITEM_LEVEL, MAX_UPGRADE, RARITY_DEF, SLOT_NAME, affixRange, findBase, generateItem, rollAffix } from '../../../../data/items';
import { itemName } from '../../../../data/items/names';
import { SOURCE_TEXT } from '../../../../data/items/sources';
import { LEGENDARIES } from '../../../../data/legendaryIds';
import { SETS } from '../../../../data/legendaries';
import { TRAITS, TRAIT_COUNT, findTrait, rollTraits, traitAmount, traitRange, traitText, traitsOf } from '../../../../data/traits';
import { newId } from '../../../../meta/common';
import { repairItem } from '../../../../meta/saving/repair';
import { describeItem, legendaryText } from '../../../../meta/stats';
import { Classes } from '../../../../sim/registry';
import { itemIcon } from '../../../../ui/core/format';
import { iconSvg } from '../../../../ui/icons/icon';

/** Grundform aus dem Bestand des Spiels, fertig für Suche und Filter */
export interface BaseEntry { id: string; name: string; slot: ItemSlotType; slotName: string; kind: string; tier: number; minLevel: number; classId: ClassId | null; className: string; source: string; /** gehört fest zu einem Einzelstück oder Set */ unique: { kind: 'legendary' | 'set'; id: string; name: string; text: string; rarity: Rarity } | null; /** alles Suchbare in einem */ words: string }
const clampLevel = (n: number) => Math.max(1, Math.min(MAX_ITEM_LEVEL, Math.round(n)));

export function bases(): BaseEntry[] {
  const legend = new Map(LEGENDARIES.filter((l) => l.base).map((l) => [l.base!, l])), piece = new Map(SETS.flatMap((s) => s.pieces.flatMap((p) => (p.base ? [[p.base, { s, p }] as const] : []))));
  return ITEM_BASES.map((b) => {
    const l = legend.get(b.id), s = piece.get(b.id), className = b.classId ? Classes.get(b.classId).name : '', source = b.from ? SOURCE_TEXT[b.from] : '';
    const unique: BaseEntry['unique'] = l ? { kind: 'legendary', id: l.id, name: l.item, text: legendaryText({ id: l.id, value: l.value }), rarity: l.mythic ? 'mythic' : 'legendary' } : s ? { kind: 'set', id: s.s.id, name: s.p.name, text: `Set „${s.s.name}“`, rarity: 'legendary' } : null;
    return { id: b.id, name: unique?.name ?? b.name, slot: b.slot, slotName: SLOT_NAME[b.slot], kind: b.kind, tier: b.tier, minLevel: b.minLevel, classId: b.classId, className, source, unique, words: [b.name, unique?.name, unique?.text, b.kind, SLOT_NAME[b.slot], className, source, b.id].filter(Boolean).join(' ').toLowerCase() };
  });
}
export const iconOf = (it: { slot: ItemSlotType; baseId?: string; weapon?: ItemInstance['weapon'] }): string => iconSvg(itemIcon({ ...it, weapon: it.weapon ?? (it.baseId ? findBase(it.baseId)?.weapon : undefined) }));

export interface Order { baseId: string; rarity?: Rarity; level?: number; /** Klasse, für die gewürfelt wird, wenn das Stück selbst keine verlangt */ classId?: ClassId; legendary?: string; set?: string; seed?: number }
/** Fertigt ein Stück aus einer bestimmten Grundform, nach denselben Regeln wie ein Fund. */
export function forge(o: Order): ItemInstance {
  const base = findBase(o.baseId); if (!base) throw new Error(`Den Gegenstand „${o.baseId}“ gibt es nicht.`); const own = bases().find((b) => b.id === o.baseId)?.unique ?? null;
  const rng = new Rng(o.seed ?? (Math.random() * 2 ** 32) >>> 0), level = clampLevel(o.level ?? base.minLevel), classId = base.classId ?? o.classId ?? 'guardian', legendary = o.legendary ?? (own?.kind === 'legendary' ? own.id : undefined), set = legendary ? undefined : o.set ?? (own?.kind === 'set' ? own.id : undefined), spec = LEGENDARIES.find((l) => l.id === legendary), rarity: Rarity = spec ? (spec.mythic ? 'mythic' : 'legendary') : set ? 'legendary' : o.rarity ?? 'rare';
  const it = generateItem(rng, { itemLevel: level, classId, slot: base.slot, ...(base.weapon ? { weapon: base.weapon } : {}), rarity, ...(legendary ? { legendary } : {}), ...(set ? { set } : {}) });
  it.baseId = base.id; it.slot = base.slot; it.classId = base.classId; if (base.weapon) it.weapon = base.weapon; else delete it.weapon; it.base = rollBase(it, rng); const piece = it.setId ? SETS.find((s) => s.id === it.setId)?.pieces.find((p) => p.slot === it.slot) : undefined;
  it.name = LEGENDARIES.find((l) => l.id === it.legendary?.id)?.item ?? piece?.name ?? itemName(rng, base, rarity, it.affixes.map((a) => a.stat)); it.uid = newId(); it.isNew = true; return it;
}
const rollBase = (it: ItemInstance, rng: Rng): ItemInstance['base'] => findBase(it.baseId)!.stats.map(({ stat, k }) => ({ stat, value: roundStat(stat, statUnit(stat, it.itemLevel, it.slot === 'weapon') * k * RARITY_DEF[it.rarity].base * rng.range(0.94, 1.06)) }));

export type Reroll = 'all' | 'base' | 'affixes' | 'traits';
/** Würfelt Teile eines Stücks neu; Grundform, Seltenheit, Level und Schmiedestufe bleiben. */
export function reroll(it: ItemInstance, what: Reroll, classId: ClassId): ItemInstance {
  const rng = new Rng((Math.random() * 2 ** 32) >>> 0), out = structuredClone(it), cls = it.classId ?? classId; if (what === 'all' || what === 'base') out.base = rollBase(out, rng);
  if (what === 'all' || what === 'affixes') { const [lo, hi] = RARITY_DEF[out.rarity].affixes; out.affixes = []; for (let n = rng.int(lo, hi); n > 0; n--) { const a = rollAffix(rng, out.slot, out.itemLevel, out.rarity, cls, out.affixes.map((x) => x.stat)); if (a) out.affixes.push(a); } }
  if (what === 'all' || what === 'traits') { const t = rollTraits({ ...out, uid: newId() }, { classId: cls }); if (t.length) out.traits = t; else delete out.traits; } return out;
}
export interface ItemPatch { itemLevel?: number; rarity?: Rarity; upgrade?: number; locked?: boolean; name?: string; affixes?: ItemInstance['affixes']; traits?: { id: string; value: number }[]; legendary?: { id: string; value: number } | null; base?: ItemInstance['base'] }
export function change(it: ItemInstance, p: ItemPatch, classId: ClassId): ItemInstance {
  let out = structuredClone(it); const level = p.itemLevel === undefined ? it.itemLevel : clampLevel(p.itemLevel), rarity = p.rarity ?? it.rarity;
  if (!RARITIES.includes(rarity)) throw new Error(`Die Seltenheit „${rarity}“ gibt es nicht.`);
  if (level !== it.itemLevel || rarity !== it.rarity) { // Werte wachsen mit: gleiche Güte des Wurfs auf dem neuen Level
    const scale = (stat: AffixStat, v: number, from: number, to: number, weapon = false) => roundStat(stat, (v / Math.max(1e-9, statUnit(stat, it.itemLevel, weapon) * from)) * statUnit(stat, level, weapon) * to), q = (r: Rarity) => (RARITY_DEF[r].quality[0] + RARITY_DEF[r].quality[1]) / 2;
    out = { ...out, itemLevel: level, rarity, base: out.base.map((b) => ({ stat: b.stat, value: scale(b.stat, b.value, RARITY_DEF[it.rarity].base, RARITY_DEF[rarity].base, it.slot === 'weapon') })), affixes: out.affixes.map((a) => ({ stat: a.stat, value: scale(a.stat, a.value, q(it.rarity), q(rarity)) })) };
    if (rarity !== it.rarity) { const f = forge({ baseId: out.baseId, rarity, level, classId }), max = RARITY_DEF[rarity].affixes[1], min = RARITY_DEF[rarity].affixes[0]; out.affixes = out.affixes.slice(0, max); for (const a of f.affixes) if (out.affixes.length < min && !out.affixes.some((x) => x.stat === a.stat)) out.affixes.push(a); if (f.traits) out.traits = f.traits; else delete out.traits; out.legendary = f.legendary; if (f.setId) out.setId = f.setId; else delete out.setId; out.name = f.name; }
  }
  if (p.upgrade !== undefined) out.upgrade = Math.max(0, Math.min(MAX_UPGRADE, Math.round(p.upgrade))); if (p.locked !== undefined) out.locked = p.locked; if (p.name?.trim()) out.name = p.name.trim().slice(0, 60);
  if (p.base) out.base = p.base; if (p.affixes) out.affixes = p.affixes; if (p.traits) { if (p.traits.length) out.traits = p.traits; else delete out.traits; }
  if (p.legendary !== undefined) { const l = p.legendary && LEGENDARIES.find((x) => x.id === p.legendary!.id); if (p.legendary && !l) throw new Error('Diese legendäre Wirkung gibt es nicht.'); out.legendary = p.legendary; if (l) { out.name = l.item; delete out.setId; } } return out;
}

/** Alles, was die Oberfläche über ein Stück zeigt */
export interface ItemView { item: ItemInstance; icon: string; type: string; score: number | null; lines: { text: string; tone: 'base' | 'affix' | 'trait' | 'legend' | 'set' | 'note' }[]; usable: boolean; /** So nimmt es das Spiel beim nächsten Laden an, wenn Werte über das Mögliche hinausgehen */ capped: boolean }
export function viewItem(it: ItemInstance, c?: CharacterSave): ItemView {
  const d = describeItem(it, c), own = repairItem(structuredClone(it)), core = (x: ItemInstance | null) => x && JSON.stringify([x.base, x.affixes, x.legendary, x.traits ?? [], x.upgrade, x.itemLevel]);
  return { item: it, icon: iconOf(it), type: d.typeLine, score: d.score, usable: d.usable, capped: core(own) !== core(it.traits ? it : { ...it, traits: [...traitsOf(it)] }), lines: [...d.base.map((l) => ({ text: l.text, tone: 'base' as const })), ...d.affixes.map((l) => ({ text: l.text, tone: 'affix' as const })), ...d.traits.map((t) => ({ text: `${t.name} ${t.tier}: ${t.text}`, tone: 'trait' as const })), ...(d.legendary ? [{ text: d.legendary, tone: 'legend' as const }] : []), ...(d.set ? [{ text: `Set „${d.set.name}“ (${d.set.worn}/${d.set.total})`, tone: 'set' as const }, ...d.set.bonuses.map((b) => ({ text: `${b.count} Teile: ${b.text}`, tone: (b.active ? 'set' : 'note') as 'set' | 'note' }))] : []), ...(d.origin ? [{ text: d.origin, tone: 'note' as const }] : [])] };
}
export interface Choices { stats: { stat: AffixStat; label: string; lo: number; hi: number; percent: boolean; shown: string }[]; traits: { id: string; name: string; text: string; lo: number; hi: number; unit: string }[]; legends: { id: string; name: string; text: string; value: number }[]; maxAffixes: number; maxTraits: number; maxLevel: number; maxUpgrade: number; rarities: { id: Rarity; name: string }[] }
/** Was sich an diesem Stück einstellen lässt, mit den Grenzen eines ehrlichen Wurfs */
export function choices(it: ItemInstance): Choices {
  return {
    stats: AFFIXES.filter((a) => a.slots.includes(it.slot)).map((a) => { const [lo, hi] = affixRange(a.stat, it.itemLevel, it.rarity); return { stat: a.stat, label: affixDef(a.stat).label, lo, hi, percent: a.format === 'percent', shown: `${formatValue(a.stat, lo)} bis ${formatValue(a.stat, hi)}` }; }),
    traits: TRAITS.flatMap((d) => { const r = (d.slots[it.slot] ?? 0) > 0 ? traitRange(d, it.rarity) : null; return r ? [{ id: d.id, name: d.name, text: traitText({ id: d.id, value: r[1] }), lo: r[0], hi: r[1], unit: d.unit ?? '' }] : []; }),
    legends: LEGENDARIES.filter((l) => l.slot === it.slot && !!l.mythic === (it.rarity === 'mythic') && RARITIES.indexOf(it.rarity) >= 4).map((l) => ({ id: l.id, name: l.item, text: legendaryText({ id: l.id, value: l.value }), value: l.value })),
    maxAffixes: RARITY_DEF[it.rarity].affixes[1], maxTraits: TRAIT_COUNT[it.rarity][1], maxLevel: MAX_ITEM_LEVEL, maxUpgrade: MAX_UPGRADE, rarities: RARITIES.map((id) => ({ id, name: RARITY_NAME[id] })),
  };
}
export const traitLabel = (t: { id: string; value: number }) => { const d = findTrait(t.id); return d ? `${d.name}, ${traitAmount(d, t.value)}` : t.id; };
export const setList = () => SETS.map((s) => ({ id: s.id, name: s.name, pieces: s.pieces.length }));
/** Alle Teile eines Sets */
export const forgeSet = (id: string, level: number, classId: ClassId): ItemInstance[] => { const s = SETS.find((x) => x.id === id); if (!s) throw new Error(`Das Set „${id}“ gibt es nicht.`); return s.pieces.map((p) => { const it = generateItem(new Rng((Math.random() * 2 ** 32) >>> 0), { itemLevel: clampLevel(level), classId, slot: p.slot, set: id }); it.uid = newId(); return it; }); };
