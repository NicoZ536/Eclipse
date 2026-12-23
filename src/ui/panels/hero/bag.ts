/** Ordnen des Gepäcks: Filter, Sortierung, Schnellauswahl. Reine Logik ohne DOM. */
import type { EquipSlot, Rarity } from '../../../contracts/ids';
import type { CharacterSave, ItemInstance, ItemSlotType } from '../../../contracts/meta';
import { canEquip, itemScore, salvageValue, sellValue, type Cost } from '../../../meta/actions';
import { rank } from '../../../data/items';
import { findTrait, traitsOf, type TraitGroup } from '../../../data/traits';

export type SlotGroup = 'all' | 'arms' | 'armor' | 'jewels';
export type BagSort = 'score' | 'rarity' | 'level' | 'newest';
export const GROUPS: { id: SlotGroup; label: string; icon: string }[] = [
  { id: 'all', label: 'Alles', icon: 'bag' }, { id: 'arms', label: 'Waffen', icon: 'weapon' }, { id: 'armor', label: 'Rüstung', icon: 'chest' }, { id: 'jewels', label: 'Schmuck', icon: 'ring' },
];
export const SORTS: { id: BagSort; label: string }[] = [{ id: 'score', label: 'Nach Platz' }, { id: 'rarity', label: 'Seltenheit' }, { id: 'level', label: 'Level' }, { id: 'newest', label: 'Neueste' }];
const GROUP_SLOTS: Record<Exclude<SlotGroup, 'all'>, ItemSlotType[]> = { arms: ['weapon', 'offhand'], armor: ['helm', 'chest', 'gloves', 'legs', 'boots'], jewels: ['amulet', 'ring'] };

export interface BagFilter {
  group: SlotGroup; /** genau dieser Ausrüstungsplatz (über die Figur gewählt) */ slot: EquipSlot | null;
  /** leer = alle Seltenheiten */ rarities: Rarity[]; usable: boolean; fresh: boolean; set: boolean; /** nur Stücke mit einer Prägung dieser Art */ trait?: TraitGroup | null; sort: BagSort;
}
export const defaultFilter = (): BagFilter => ({ group: 'all', slot: null, rarities: [], usable: false, fresh: false, set: false, sort: 'score' });
export const slotType = (s: EquipSlot): ItemSlotType => (s === 'ring1' || s === 'ring2' ? 'ring' : s);
/** Anzahl zusätzlicher Einschränkungen (Gruppe und Platz sind anderswo sichtbar). */
export const activeFilters = (f: BagFilter): number => (f.rarities.length ? 1 : 0) + +f.usable + +f.fresh + +f.set + +!!f.trait;

/** Arten der Prägungen in Worten und als Zeichen */
export const TRAIT_GROUPS: { id: TraitGroup; label: string; icon: string }[] = [{ id: 'offense', label: 'Angriff', icon: 'sword' }, { id: 'defense', label: 'Schutz', icon: 'guardian' }, { id: 'motion', label: 'Bewegung', icon: 'boots' }, { id: 'gain', label: 'Ertrag', icon: 'gold' }, { id: 'ally', label: 'Gefährten', icon: 'heart' }];
/** Arten der Prägungen eines Stücks in ihrer Reihenfolge */
export const traitGroups = (it: ItemInstance): TraitGroup[] => traitsOf(it).flatMap((t) => findTrait(t.id)?.group ?? []);

/** Ein Fach des Gepäcks: ein Ausrüstungsplatz oder die lohnenden Stücke obenauf */
export interface Shelf { id: ItemSlotType | 'better' | 'all'; label: string; icon: string; items: ItemInstance[] }
const PLACES: [ItemSlotType, string][] = [['weapon', 'Waffen'], ['offhand', 'Nebenhand'], ['helm', 'Helme'], ['chest', 'Brust'], ['gloves', 'Handschuhe'], ['legs', 'Beine'], ['boots', 'Stiefel'], ['amulet', 'Amulette'], ['ring', 'Ringe']];
/**
 * Teilt die geordnete Liste in Fächer. Lohnendes steht zuoberst und nicht noch einmal in seinem Fach, damit jedes Stück genau einen Ort hat.
 * Andere Sortierungen bleiben eine durchgehende Liste: Wer nach Seltenheit ordnet, will das Beste zuerst sehen und nicht je Platz.
 */
export function shelves(list: ItemInstance[], sort: BagSort, better: (i: ItemInstance) => boolean): Shelf[] {
  if (sort !== 'score') return list.length ? [{ id: 'all', label: 'Gepäck', icon: 'bag', items: list }] : [];
  const up = list.filter(better), top = new Set(up), out: Shelf[] = up.length ? [{ id: 'better', label: 'Stärker als angelegt', icon: 'arrow', items: up }] : [];
  for (const [id, label] of PLACES) { const items = list.filter((i) => i.slot === id && !top.has(i)); if (items.length) out.push({ id, label, icon: id, items }); } return out;
}

/** Sichtbares Gepäck, mit `from` auch andere Stücke wie die Funde der Reise. `fresh` enthält alles, was beim Öffnen des Fensters neu war. */
export function arrange(c: CharacterSave, f: BagFilter, fresh: ReadonlySet<string> = new Set(), from: readonly ItemInstance[] = c.inventory): ItemInstance[] {
  const want = f.slot ? slotType(f.slot) : null;
  const list = from.map((it, i) => ({ it, i, score: 0 })).filter(({ it }) => (want ? it.slot === want : f.group === 'all' || GROUP_SLOTS[f.group].includes(it.slot))
    && (!f.rarities.length || f.rarities.includes(it.rarity)) && (!f.usable || canEquip(c, it)) && (!f.fresh || fresh.has(it.uid) || it.isNew) && (!f.set || !!it.setId) && (!f.trait || traitGroups(it).includes(f.trait)));
  if (f.sort === 'score' || f.sort === 'rarity') for (const x of list) x.score = itemScore(c, x.it) - (canEquip(c, x.it) ? 0 : 10000);
  const by: Record<BagSort, (a: typeof list[number], b: typeof list[number]) => number> = {
    score: (a, b) => b.score - a.score, rarity: (a, b) => rank(b.it.rarity) - rank(a.it.rarity) || b.score - a.score, level: (a, b) => b.it.itemLevel - a.it.itemLevel || rank(b.it.rarity) - rank(a.it.rarity), newest: () => 0,
  };
  return list.sort((a, b) => by[f.sort](a, b) || b.i - a.i).map((x) => x.it);
}
/** Kennungen aller ungesperrten Gegenstände bis einschließlich dieser Seltenheit. `spare` nimmt aus, was der Held besser selbst trägt. */
export const pickUpTo = (list: ItemInstance[], max: Rarity, spare: (i: ItemInstance) => boolean = () => false): string[] => { const top = rank(max); return list.filter((i) => !i.locked && rank(i.rarity) <= top && !spare(i)).map((i) => i.uid); };
/** Kennungen von allem, was dem Helden nichts bringt: tragbar, in keiner Zahl besser als das Angelegte, nicht gesperrt und nicht wertvoll. */
export const pickWeaker = (list: ItemInstance[], look: (i: ItemInstance) => { verdict: unknown; damage: number; toughness: number } | null): string[] => list.filter((i) => { if (i.locked || isValuable(i)) return false; const g = look(i); return !!g && !g.verdict && g.damage <= 0 && g.toughness <= 0; }).map((i) => i.uid);
/** Vor dem Zerlegen oder Verkaufen nachfragen? Ab Episch, bei Sets, legendärer Wirkung oder höherer Schmiedestufe. */
export const isValuable = (it: ItemInstance): boolean => rank(it.rarity) >= 3 || !!it.legendary || !!it.setId || it.upgrade >= 4;
/** Ein einzelnes Stück ab Selten geht nie mit einem einzigen Tipp dahin: Es gibt keinen Rückkauf. */
export const asksFirst = (it: ItemInstance): boolean => rank(it.rarity) >= 2 || isValuable(it);
/** Gesamtertrag einer Auswahl. */
export function yieldOf(items: ItemInstance[]): { salvage: Cost; gold: number } {
  const salvage: Cost = {}; let gold = 0;
  for (const it of items) { gold += sellValue(it); const v = salvageValue(it); for (const k in v) { const r = k as keyof Cost; salvage[r] = (salvage[r] ?? 0) + v[r]!; } }
  return { salvage, gold };
}
