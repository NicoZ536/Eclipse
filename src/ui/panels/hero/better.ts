/** Lohnt sich der Wechsel? Reine Logik ohne DOM. */
import type { EquipSlot } from '../../../contracts/ids';
import { EQUIP_SLOTS } from '../../../contracts/ids';
import type { CharacterSave, ItemInstance, ItemSlotType, ProfileSave } from '../../../contracts/meta';
import { findTrait, traitAmount, traitText, wornTraits } from '../../../data/traits';
import { canEquip, compareItem, describeItem, legendaryText, type ItemCompare } from '../../../meta/actions';

/** Unterhalb dieser Veränderung in Prozent zeigt der Vergleich ±0. */
export const NIL = 0.05;
/** Spürbarer Gewinn, der einen Verlust auf der anderen Seite mindestens vierfach aufwiegt. */
export const isGain = (v: Pick<ItemCompare, 'damage' | 'toughness'>): boolean => { const hi = Math.max(v.damage, v.toughness), lo = Math.min(v.damage, v.toughness); return hi >= NIL && (lo > -NIL || -lo * 4 <= hi); };
const wearKey = (i: ItemInstance) => `${i.uid}+${i.upgrade}~${i.rerolls ?? 0}`;
/** up = stärker als das Getragene · effect = Zahlen allein sagen es nicht: Eine besondere Wirkung käme dazu oder ginge verloren */
export type Verdict = 'up' | 'effect' | null;
/** Urteil samt der beiden Zahlen, aus denen es folgt: So trägt jede Zelle dieselben Werte wie die Gegenüberstellung */
export interface Gauge { verdict: Verdict; /** Veränderung in Prozent gegenüber dem Getragenen */ damage: number; toughness: number; /** bringt andere Angriffe mit */ style: boolean }
const gauges = new WeakMap<ItemInstance, { key: string; gauge: Gauge | null }>();
/** Dieselbe Rechnung wie in der Gegenüberstellung, damit Pfeil und Zahlen nie auseinanderlaufen; je Ausrüstungsstand gemerkt. null = nicht tragbar oder schon angelegt */
export function gauge(p: ProfileSave, c: CharacterSave, it: ItemInstance): Gauge | null {
  if (!canEquip(c, it)) return null;
  const key = [wearKey(it), c.id, c.level, ...Object.values(c.equipment).map((i) => (i ? wearKey(i) : '')), JSON.stringify([c.attributes, c.talents, c.loadout, p.hub.sanctuary])].join('|'), known = gauges.get(it); if (known?.key === key) return known.gauge;
  const cmp = compareItem(p, c, it), out = cmp && cmp.current?.uid !== it.uid ? { verdict: verdictOf(it, cmp), damage: cmp.damage, toughness: cmp.toughness, style: !!cmp.styleChange && !!cmp.current } : null; gauges.set(it, { key, gauge: out }); return out;
}
/** Lohnt sich ein Blick? */
export const judge = (p: ProfileSave, c: CharacterSave, it: ItemInstance): Verdict => gauge(p, c, it)?.verdict ?? null;
/** Ab so vielen Stufen Unterschied sind Prägungen ein Grund, nachzusehen: etwa episch statt ungewöhnlich */
const TELLING = 4;
/** Gewinnen die Zahlen nur knapp gegen deutlich stärkere Prägungen, oder verlieren sie knapp, obwohl das Stück deutlich stärker geprägt ist? */
const traitsWeigh = (v: ItemCompare, gain: boolean): boolean => (gain ? v.traitShift <= -TELLING && Math.max(v.damage, v.toughness) < 5 : v.traitShift >= TELLING && Math.min(v.damage, v.toughness) > -6);
/** Wer eine legendäre Wirkung oder einen Set-Bonus hergäbe, bekommt keinen Pfeil: Das muss er selbst abwägen. */
export function verdictOf(it: ItemInstance, cmp: ItemCompare | null): Verdict {
  if (!cmp || cmp.current?.uid === it.uid) return null; if (!cmp.current) return 'up';
  const gain = isGain(cmp), loses = !!cmp.current.legendary || !!cmp.current.setId; return (cmp.effectChange && (loses ? gain || !!it.legendary : !gain)) || traitsWeigh(cmp, gain) ? 'effect' : gain ? 'up' : null;
}
export const isBetter = (p: ProfileSave, c: CharacterSave, it: ItemInstance): boolean => judge(p, c, it) === 'up';
/** Was die beiden Zahlen nicht sagen: andere Kampfweise, besondere Wirkung kommt oder geht. */
export function verdictNotes(it: ItemInstance, cmp: ItemCompare): string[] {
  const out: string[] = [], cur = cmp.current; if (cmp.styleChange) out.push(cur ? 'Andere Waffenart: Deine Angriffe ändern sich.' : 'Bringt eigene Angriffe mit.');
  if (cur?.legendary && cur.legendary.id !== it.legendary?.id) out.push(`Du verlierst die Wirkung von ${cur.name}.`); else if (it.legendary && cur?.legendary?.id !== it.legendary.id) out.push('Bringt eine besondere Wirkung mit.'); else if (cmp.effectChange) out.push('Ein Set-Bonus ändert sich.');
  if (cur && Math.abs(cmp.traitShift) >= TELLING) out.push(`${cmp.traitShift > 0 ? 'Stärker' : 'Schwächer'} geprägt als ${cur.name}. Das zählt in den Prozenten nicht mit.`); return out;
}

/** Ein Platz, der sich ändert */ export interface Swap { slot: EquipSlot; prev: ItemInstance | null; next: ItemInstance; damage: number; toughness: number }
export interface Change { name: string; text: string; /** Betrag vorher und nachher, fehlt bei besonderen Wirkungen */ from?: string; to?: string }
export interface Plan { swaps: Swap[]; /** der Held, wie er danach dasteht */ after: CharacterSave; lost: Change[]; won: Change[] }
const PLACES: readonly ItemSlotType[] = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring', 'ring'];
/** Besondere Wirkungen und wirksame Set-Boni der angelegten Stücke */
function powersOf(c: CharacterSave): Map<string, Change> {
  const out = new Map<string, Change>(); for (const it of Object.values(c.equipment)) { if (!it) continue; if (it.legendary) out.set('l' + it.legendary.id, { name: it.name, text: legendaryText(it.legendary) }); if (it.setId) { const s = describeItem(it, c).set; s?.bonuses.filter((b) => b.active).forEach((b) => out.set(`s${it.setId}${b.count}`, { name: `${s.name}, ${b.count} Teile`, text: b.text })); } } return out;
}
/**
 * „Alles anlegen“: das Stärkste je Platz, am Held durchgespielt, ohne etwas zu ändern. Nur klare Gewinne; eine andere Waffenart ändert die Angriffe und bleibt eigene Wahl.
 * Jeder Wechsel verschiebt die Werte ein wenig, deshalb zwei Durchgänge: Danach steht im Gepäck nichts mehr, das noch stärker wäre. `skip` lässt Stücke liegen.
 */
export function planBest(p: ProfileSave, c: CharacterSave, skip: ReadonlySet<string> = new Set()): Plan | null {
  const after: CharacterSave = { ...c, equipment: { ...c.equipment }, inventory: c.inventory.filter((i) => !skip.has(i.uid)) };
  for (let round = 0, moved = true; round < 3 && moved; round++) { moved = false; for (const type of PLACES) {
    let best: { it: ItemInstance; cmp: ItemCompare } | null = null, top = 0; for (const it of after.inventory) { if (it.slot !== type) continue; const cmp = compareItem(p, after, it); if (!cmp || verdictOf(it, cmp) !== 'up' || (cmp.styleChange && cmp.current)) continue; const v = cmp.damage + cmp.toughness; if (!best || v > top) { best = { it, cmp }; top = v; } }
    if (!best) continue; moved = true; const { it, cmp } = best; after.inventory = after.inventory.filter((i) => i !== it); if (cmp.current && !skip.has(cmp.current.uid)) after.inventory.push(cmp.current); after.equipment[cmp.slot] = it;
  } }
  const swaps = EQUIP_SLOTS.flatMap((slot): Swap[] => { const next = after.equipment[slot], prev = c.equipment[slot] ?? null; if (!next || next === prev) return []; const cmp = compareItem(p, c, next, slot); return [{ slot, prev, next, damage: cmp?.damage ?? 0, toughness: cmp?.toughness ?? 0 }]; }); if (!swaps.length) return null;
  const a = wornTraits(Object.values(c.equipment)), b = wornTraits(Object.values(after.equipment)), lost: Change[] = [], won: Change[] = [], was = powersOf(c), now = powersOf(after); for (const [k, v] of was) if (!now.has(k)) lost.push(v); for (const [k, v] of now) if (!was.has(k)) won.push(v);
  for (const id of new Set([...a, ...b].map((t) => t.id))) { const def = findTrait(id), from = a.find((t) => t.id === id)?.value ?? 0, to = b.find((t) => t.id === id)?.value ?? 0; if (def && Math.abs(to - from) > 1e-6) (to < from ? lost : won).push({ name: def.name, text: traitText({ id, value: Math.max(from, to) }), from: from ? traitAmount(def, from) : '–', to: to ? traitAmount(def, to) : '–' }); }
  return { swaps, after, lost, won };
}
