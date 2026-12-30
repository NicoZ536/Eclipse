import { TOKENS } from '../../scripting/nodes/kampf';
import type { AbilityDef, ClassDef } from '../../../contracts/defs';
import { CLASS_WEAPONS, RARITY_COLOR, RARITY_NAME, type ClassId, type Rarity, type WeaponType, WEAPON_KIN, weaponKin } from '../../../contracts/ids';
import type { AffixStat, ItemSlotType } from '../../../contracts/meta';
import { AFFIXES, AFFIX_EFFECTS, type AffixDef, affixIndex } from '../../../data/affixes';
import { ITEM_BASES, type ItemBase, baseIndex, findBase } from '../../../data/items';
import { RARITY_DEF } from '../../../data/items/generate';
import type { ItemLook, Solid } from '../../../data/items/looks/solids';
import type { Source } from '../../../data/items/sources';
import { LEGENDARIES, type LegendarySpec } from '../../../data/legendaryIds';
import { SETS, type SetDef } from '../../../data/legendaries';
import { SPECIALS, type SpecialDef } from '../../../data/specials';
import { TRAITS, type TraitDef, traitIndex } from '../../../data/traits';
import type { Applier, Finding, SimHost } from '../../section';
import { type AffixCard, type GearData, type ItemCard, type LegendCard, type SetCard, type TraitCard, shape } from '../../shape/gear';
import { bundle } from './effects';
import { ORDER, type Swaps, stage } from './shelf';

const mutable = <T>(l: readonly T[]) => l as T[];
/** Fundort, den kein Gebiet kennt: Das Stück fällt nur über Beute, Set oder Einzelstück. */ const NOWHERE = 'x_nur_beute';
/** Bauplan eines vorhandenen Stücks in eigenen Farben und eigener Größe. Figur, Boden und Taschenzeichen zeichnen alle daraus. */
export function lookFrom(c: ItemCard): (() => ItemLook) | undefined {
  const from = c.look && findBase(c.look.from)?.look; if (!from) return undefined; const { colors, size } = c.look!, grow = (l: Solid[]): Solid[] => (size ? [{ k: 'group', at: [0, 0, 0], items: l, s: size }] : l); let made: ItemLook | null = null;
  return () => { if (made) return made; const l = from(); return (made = { ...l, main: grow(l.main), ...(l.side ? { side: grow(l.side) } : {}), ...(l.item ? { item: grow(l.item) } : {}), ...(l.spots ? { spots: Object.fromEntries(Object.entries(l.spots).map(([k, v]) => [k, v && grow(v)])) } : {}), ...(colors ? { tint: { ...l.tint, ...colors } } : {}) }); };
}
const baseOf = (id: string, c: ItemCard): ItemBase => ({ id, name: c.name, gender: c.gender, slot: c.slot as ItemSlotType, tier: c.tier, minLevel: c.minLevel, classId: (c.classId ?? null) as ClassId | null, ...(c.weapon ? { weapon: c.weapon as WeaponType } : {}), ...(c.weight ? { weight: c.weight as ItemBase['weight'] } : {}), kind: c.kind, stats: c.stats.map((s) => ({ stat: s.stat as AffixStat, k: s.k })), ...(c.only ? { from: NOWHERE as Source } : c.from ? { from: c.from as Source } : {}), ...(lookFrom(c) ? { look: lookFrom(c) } : {}) });
/** Beschreibungen der Einträge des Spiels: der Anfang jeder Anpassung und jeder Kopie */
export const cardOfBase = (b: ItemBase): ItemCard => ({ name: b.name, gender: b.gender, slot: b.slot, kind: b.kind, minLevel: b.minLevel, tier: b.tier, ...(b.classId ? { classId: b.classId } : {}), ...(b.weapon ? { weapon: b.weapon } : {}), ...(b.weight ? { weight: b.weight } : {}), stats: b.stats.map((s) => ({ ...s })), ...((b.from as string) === NOWHERE ? { only: true as const } : b.from ? { from: b.from } : {}), ...(b.look ? { look: { from: b.id } } : {}) });
export const cardOfLegend = (l: LegendarySpec): LegendCard => ({ item: l.item, slot: l.slot, value: l.value, text: l.text, ...(l.base ? { base: l.base } : {}), ...(l.classes ? { classes: [...l.classes] } : {}), ...(l.from ? { from: l.from } : {}), ...(l.mythic ? { mythic: true as const } : {}), effects: [{ id: l.id, value: 1 }] });
export const cardOfSet = (s: SetDef): SetCard => ({ name: s.name, lore: s.lore, ...(s.from ? { from: s.from } : {}), pieces: s.pieces.map((p) => ({ ...p })), bonuses: s.bonuses.map((b) => ({ count: b.count, text: b.text, effects: [{ ...b.effect }] })) });
export const cardOfTrait = (t: TraitDef): TraitCard => ({ name: t.name, group: t.group, text: t.text, unit: t.unit, digits: t.digits, tiers: [...t.tiers], cap: t.cap, slots: { ...t.slots }, effects: [{ id: t.id, value: 1 }] });
export const cardOfAffix = ({ stat: _s, ...a }: AffixDef): AffixCard => ({ ...a, slots: [...a.slots] });
/** Verweist eine Karte nur auf die Wirkung des Spiels mit derselben Kennung, bleibt deren Eintrag, wie er ist. */ const same = (id: string, l: readonly { id: string; value: number }[]) => l.length === 1 && l[0]!.id === id && l[0]!.value === 1;

export default { shape, mount({ registry: r }) {
  const settle = stage(ORDER.gear); return { set(d) { settle(Object.values(d).some((t) => Object.keys(t as object).length) ? (swaps) => build(swaps, d) : null); } };
  function build(swaps: Swaps, d: Readonly<GearData>): void {
  /** Ersetzt oder ergänzt einen Eintrag einer Liste an Ort und Stelle */ const place = <T extends object>(l: readonly T[], i: number, v: T) => { if (i < 0) return swaps.push(mutable(l), v); const was = l[i]!; swaps.do(() => { mutable(l)[i] = v; }, () => { mutable(l)[i] = was; }); };
  const index = <K, V>(m: Map<K, V>, k: K, v: V) => { const had = m.has(k), was = m.get(k); swaps.do(() => void m.set(k, v), () => { if (had) m.set(k, was as V); else m.delete(k); }); };
  /** Verknüpft eine Kennung mit ihren Wirkungen. Eigene Fassungen des Spiels laufen über einen Vermittler, denn der ursprüngliche Eintrag kann selbst Teil der Fassung sein. */
  const link = (id: string, l: readonly { id: string; value: number }[]) => { if (same(id, l)) return; const known = r.Effects.find(id); if (!known) return swaps.add(r.Effects, id, bundle(id, l)); const inner = `${id}__spiel`; if (l.some((e) => e.id === id)) swaps.add(r.Effects, inner, { ...known, id: inner }); swaps.put(r.Effects, id, bundle(id, l.map((e) => (e.id === id ? { ...e, id: inner } : e)))); };
      for (const [id, w] of Object.entries(d.weapons)) {
        const like = weaponKin(w.like), cls = r.Classes.find(w.classId), chain = w.chain.filter((x) => r.Abilities.find(x)), heavy = r.Abilities.find(w.heavy); if (!cls || !chain.length || !heavy) continue;
        // Die Folge gehört zur Waffe, nicht zur Fähigkeit: Jeder Schlag bekommt für sie einen eigenen Eintrag, der auf den nächsten zeigt.
        const blow = (x: string, n: number): string => { const a = r.Abilities.get(x), own = `${id}_l${n + 1}`; swaps.add(r.Abilities, own, { ...a, id: own, slot: 'light', weapon: id as WeaponType, classId: cls.id, cooldown: 0, next: `${id}_l${((n + 1) % chain.length) + 1}`, like: a.like ?? a.id } satisfies AbilityDef); return own; };
        const first = chain.map(blow)[0]!, strong = `${id}_h`; swaps.add(r.Abilities, strong, { ...heavy, id: strong, slot: 'heavy', weapon: id as WeaponType, classId: cls.id, like: heavy.like ?? heavy.id }); delete (r.Abilities.get(strong) as Partial<AbilityDef>).next;
        const entry: ClassDef['weapons'][number] = { type: id as WeaponType, name: w.name, desc: w.desc, light: first, heavy: strong }; swaps.set(WEAPON_KIN, id, like); swaps.push(cls.weapons, entry); const carried = CLASS_WEAPONS[cls.id]; if (carried) swaps.push(carried, id as WeaponType);
      }
      for (const [id, c] of Object.entries(d.items)) { const b = baseOf(id, c), i = ITEM_BASES.findIndex((x) => x.id === id); if (i < 0 && !id.startsWith('x_')) continue; place(ITEM_BASES, i, b); index(baseIndex as Map<string, ItemBase>, id, b); }
      for (const [id, c] of Object.entries(d.legends)) { const i = LEGENDARIES.findIndex((x) => x.id === id); if (i < 0 && !id.startsWith('x_')) continue; const was = LEGENDARIES[i]; place(LEGENDARIES, i, { ...(was?.door ? { door: was.door } : {}), id, item: c.item, slot: c.slot, value: c.value, text: c.text, ...(c.base ? { base: c.base } : {}), ...(c.classes ? { classes: c.classes as ClassId[] } : {}), ...(c.from ? { from: c.from as Source } : {}), ...(c.mythic ? { mythic: true } : {}) }); link(id, c.effects); }
      for (const [id, c] of Object.entries(d.sets)) { const i = SETS.findIndex((x) => x.id === id); if (i < 0 && !id.startsWith('x_')) continue; place(SETS, i, { id, name: c.name, lore: c.lore, ...(c.from ? { from: c.from as Source } : {}), pieces: c.pieces as SetDef['pieces'], bonuses: c.bonuses.map((b, n) => { if (b.effects.length === 1) return { count: b.count, text: b.text, effect: { ...b.effects[0]! } }; const e = `${id}__stufe${n + 1}`; swaps.add(r.Effects, e, bundle(e, b.effects)); return { count: b.count, text: b.text, effect: { id: e, value: 1 } }; }) }); }
      for (const [id, c] of Object.entries(d.traits)) { const i = TRAITS.findIndex((x) => x.id === id); if (i < 0 && !id.startsWith('x_')) continue; const { effects, ...rest } = c, was = TRAITS[i], t = { ...(was?.element ? { element: was.element } : {}), ...(was?.classes ? { classes: was.classes } : {}), ...rest, id } as TraitDef; place(TRAITS, i, t); index(traitIndex as Map<string, TraitDef>, id, t); link(id, effects); }
      for (const [id, c] of Object.entries(d.affixes)) { const i = AFFIXES.findIndex((x) => x.stat === id); if (i < 0 && !id.startsWith('x_')) continue; const { effects, ...rest } = c, a = { ...rest, stat: id as AffixStat } as AffixDef; place(AFFIXES, i, a); index(affixIndex as Map<string, AffixDef>, id, a); if (i < 0) { swaps.add(r.Effects, id, bundle(id, effects ?? [])); index(AFFIX_EFFECTS, id, c.format === 'percent' ? 100 : 1); } }
      for (const [id, c] of Object.entries(d.specials)) { const i = SPECIALS.findIndex((x) => x.id === id), a = r.Abilities.find(c.ability); if (!a || (i < 0 && !id.startsWith('x_'))) continue; if (c.ability !== id) { const own: AbilityDef = { ...a, id, slot: 'special', name: c.name, desc: c.desc, icon: c.icon, like: a.like ?? a.id, energy: 0 }; if (r.Abilities.find(id)) swaps.put(r.Abilities, id, own); else swaps.add(r.Abilities, id, own); } place(SPECIALS, i, { ...(SPECIALS[i] ?? {}), id, name: c.name, desc: c.desc, icon: c.icon, level: c.level, cost: c.cost } as SpecialDef); }
      for (const [id, c] of Object.entries(d.tokens)) index(TOKENS, id, c.name);
      for (const [k, c] of Object.entries(d.rarities)) { const id = k as Rarity, def = RARITY_DEF[id]; if (c.name) swaps.set(RARITY_NAME, id, c.name); if (c.color) swaps.set(RARITY_COLOR, id, c.color); for (const f of ['weight', 'affixes', 'quality', 'base', 'minLevel'] as const) if (c[f] !== undefined) swaps.set(def, f, c[f] as never); }
  }
}, verify(d, { registry: r }) {
  const out: Finding[] = [], say = (level: Finding['level'], what: string, text: string) => out.push({ level, text: `${what}: ${text}` }), effect = (id: string) => id.startsWith('x_') || !!r.Effects.find(id), skill = (id: string) => id.startsWith('x_') || !!r.Abilities.find(id), base = (id: string) => !!d.items[id] || !!findBase(id);
  for (const [, w] of Object.entries(d.weapons)) { const n = `Waffenart „${w.name}“`; for (const x of [...w.chain, w.heavy]) if (!skill(x)) say('error', n, `Den Angriff „${x}“ gibt es nicht.`); if (!r.Classes.find(w.classId) && !w.classId.startsWith('x_')) say('error', n, `Die Klasse „${w.classId}“ gibt es nicht.`); }
  for (const [id, w] of Object.entries(d.weapons)) if (!Object.values(d.items).some((i) => i.weapon === id)) say('warn', `Waffenart „${w.name}“`, 'Noch kein Gegenstand gehört dazu. Lege eine Waffe dieser Art an, sonst findet sie niemand.');
  for (const c of Object.values(d.items)) { const n = `Gegenstand „${c.name}“`; if (c.slot === 'weapon' && !c.weapon) say('error', n, 'Eine Waffe braucht eine Waffenart.'); if (c.look && !base(c.look.from)) say('error', n, `Das Aussehen „${c.look.from}“ gibt es nicht.`); if (!c.stats.length) say('warn', n, 'Er hat noch keine Grundwerte.'); for (const s of c.stats) if (!affixIndex.has(s.stat as AffixStat) && !d.affixes[s.stat]) say('error', n, `Den Wert „${s.stat}“ gibt es nicht.`); }
  const link = (n: string, l: readonly { id: string }[] | undefined) => { for (const e of l ?? []) if (!effect(e.id)) say('error', n, `Die Wirkung „${e.id}“ gibt es nicht.`); if (l && !l.length) say('warn', n, 'Es hat noch keine Wirkung.'); };
  for (const c of Object.values(d.legends)) { link(`Einzelstück „${c.item}“`, c.effects); if (c.base && !base(c.base)) say('error', `Einzelstück „${c.item}“`, `Die Grundform „${c.base}“ gibt es nicht.`); } for (const c of Object.values(d.traits)) link(`Prägung „${c.name}“`, c.effects); for (const c of Object.values(d.affixes)) link(`Eigenschaft „${c.label}“`, c.effects);
  for (const c of Object.values(d.sets)) { for (const b of c.bonuses) { link(`Set „${c.name}“`, b.effects); if (b.count > c.pieces.length) say('error', `Set „${c.name}“`, `Ein Bonus verlangt ${b.count} Teile, es gibt nur ${c.pieces.length}.`); } for (const p of c.pieces) if (p.base && !base(p.base)) say('error', `Set „${c.name}“`, `Die Grundform „${p.base}“ gibt es nicht.`); }
  for (const c of Object.values(d.specials)) if (!skill(c.ability)) say('error', `Verbrauchbares „${c.name}“`, `Die Fähigkeit „${c.ability}“ gibt es nicht.`); return out;
} } satisfies Applier<GearData, SimHost>;
