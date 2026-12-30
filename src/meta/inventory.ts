/** Ausrüsten, Sperren, Zerlegen, Verkaufen. */
import { wears } from '../contracts/ids';
import type { EquipSlot, Rarity, RegionId, ResourceId } from '../contracts/ids';
import { EQUIP_SLOTS, REGION_RESOURCE, STORY_REGIONS } from '../contracts/ids';
import type { CharacterSave, ItemInstance, MetaAction, ProfileSave } from '../contracts/meta';
import { rank } from '../data/items';
import { pace } from '../data/pace';
import { traitWorth } from '../data/traits';
import { type Cost, addCost, costText, count, done, fail, findItem, grant } from './common';
import { betterHand, itemScore } from './stats';

export const INVENTORY_CAP = 120;
/** Bis hierhin nimmt das Gepäck Funde aus Reisen auch über die Grenze hinaus an; erst darüber wird Gewöhnliches und Ungewöhnliches zerlegt. */
export const BAG_LIMIT = 180;
/** Ab hier beginnt keine neue Reise: Funde ab Selten werden nie still zerlegt, und ein Spielstand darf nicht über die Grenze des Servers wachsen (LIMITS.saveBytes). */
export const BAG_FULL = 300;
export const slotsFor = (it: ItemInstance): EquipSlot[] => (it.slot === 'ring' ? ['ring1', 'ring2'] : [it.slot]);
export const isEquipSlot = (s: unknown): s is EquipSlot => EQUIP_SLOTS.includes(s as EquipSlot);
export const canEquip = (c: CharacterSave, it: ItemInstance): boolean => wears(c.classId, it.classId);

/** Zielslot beim Anlegen: Wunschslot, sonst freier Ringplatz, sonst die Hand, an der ein Ring mehr bringt. Ohne `p` entscheidet die grobe Stärke. */
export function targetSlot(c: CharacterSave, it: ItemInstance, wish?: EquipSlot, p?: ProfileSave): EquipSlot | null {
  const s = slotsFor(it); if (wish) return s.includes(wish) ? wish : null;
  const free = s.find((x) => !c.equipment[x]); if (free) return free; if (s.length > 1 && p && canEquip(c, it)) return betterHand(p, c, it);
  return s.reduce((a, b) => (itemScore(c, c.equipment[b]!) < itemScore(c, c.equipment[a]!) ? b : a));
}
export const equip = (uid: string, slot?: EquipSlot): MetaAction => (p, c) => {
  const at = findItem(c, uid); if (!at) return fail('Gegenstand nicht gefunden');
  if (!canEquip(c, at.item)) return fail('Passt nicht zu deiner Klasse');
  if (at.slot) { // Ringe zwischen den Händen tauschen
    if (!slot || slot === at.slot) return fail('Bereits angelegt'); if (!slotsFor(at.item).includes(slot)) return fail('Falscher Platz');
    const other = c.equipment[slot]; c.equipment[slot] = at.item; if (other) c.equipment[at.slot] = other; else delete c.equipment[at.slot]; return done();
  }
  const to = targetSlot(c, at.item, slot, p); if (!to) return fail('Falscher Platz');
  const old = c.equipment[to]; at.item.isNew = false; c.equipment[to] = at.item;
  if (old) c.inventory[at.index] = old; else c.inventory.splice(at.index, 1);
  return done(`${at.item.name} angelegt`);
};
/**
 * Legt einen Fund der laufenden Reise an. Das abgelegte Stück kommt immer ins Gepäck, auch wenn es voll ist. Wer die Aktion ruft, steht dafür ein, dass der
 * Fund echt ist, und vermerkt ihn im Lauf (`claimed`). Rechnet überall gleich: Browser und Server kommen zum selben Stand.
 */
export const equipFind = (find: ItemInstance, slot?: EquipSlot): MetaAction => (p, c) => {
  if (findItem(c, find.uid)) return fail('Diesen Fund hast du schon'); if (!canEquip(c, find)) return fail('Passt nicht zu deiner Klasse');
  const to = targetSlot(c, find, slot, p); if (!to) return fail('Falscher Platz'); const old = c.equipment[to];
  c.equipment[to] = { ...structuredClone(find), isNew: false }; if (old) c.inventory.push(old); return done(`${find.name} angelegt`);
};
export const unequip = (slot: EquipSlot): MetaAction => (_p, c) => {
  const it = c.equipment[slot]; if (!it) return fail('Platz ist leer'); if (c.inventory.length >= INVENTORY_CAP) return fail('Dein Gepäck ist voll');
  delete c.equipment[slot]; c.inventory.push(it); return done();
};
/** Mehrere Plätze in einem Zug umrüsten; ohne `uid` wird der Platz leer. Klappt einer nicht, bleibt alles, wie es war. Erst anlegen, dann ablegen: So ist im Gepäck wieder frei, was vorher frei war. */
export const wearAll = (want: readonly { slot: EquipSlot; uid: string | null }[]): MetaAction => (p, c) => {
  const t: CharacterSave = { ...c, equipment: { ...c.equipment }, inventory: [...c.inventory] };
  for (const w of [...want].sort((a, b) => Number(!a.uid) - Number(!b.uid))) { const r = (w.uid ? equip(w.uid, w.slot) : unequip(w.slot))(p, t); if (!r.ok) return r; } c.equipment = t.equipment; c.inventory = t.inventory; return done();
};
export const toggleLock = (uid: string): MetaAction => (_p, c) => { const at = findItem(c, uid); if (!at) return fail('Gegenstand nicht gefunden'); at.item.locked = !at.item.locked; return done(at.item.locked ? 'Gesperrt' : 'Entsperrt'); };
/** Entfernt die Neu-Markierung; `'*'` gilt für das ganze Gepäck, eine Liste für genau diese Stücke. */
export const markSeen = (uid: string | readonly string[]): MetaAction => (_p, c) => {
  if (typeof uid !== 'string') { for (const i of c.inventory) if (uid.includes(i.uid)) i.isNew = false; return done(); }
  if (uid === '*') { for (const i of c.inventory) i.isNew = false; return done(); }
  const at = findItem(c, uid); if (!at) return fail('Gegenstand nicht gefunden'); at.item.isNew = false; return done();
};

// ---------------------------------------------------------------- Werte
const SELL: Record<Rarity, number> = { common: 1, uncommon: 2, rare: 4, epic: 9, legendary: 22, mythic: 50 };
const ESSENCE: Record<Rarity, number> = { common: 1, uncommon: 3, rare: 7, epic: 18, legendary: 45, mythic: 110 };
const SHARDS: Record<Rarity, number> = { common: 0, uncommon: 0, rare: 0, epic: 2, legendary: 8, mythic: 25 };
/** Prägungen heben den Wert um 1,5 % je Stufe: Ungewöhnliches um 2 %, Mythisches um 30 %. */
export const sellValue = (it: ItemInstance): number => it.gift ? 0 : Math.round((4 + it.itemLevel * 0.9) * SELL[it.rarity] * (1 + it.upgrade * 0.1) * (1 + traitWorth(it) * 0.015));
/** Regionaler Rohstoff, der zu einem Gegenstandslevel gehört. */
export function regionalFor(itemLevel: number, p?: ProfileSave): ResourceId {
  // Kosten verlangen nie Rohstoffe aus einer Region, die noch versiegelt ist
  const open = p ? Math.max(0, ...p.story.unlockedRegions.map((r) => STORY_REGIONS.indexOf(r))) : 4, i = Math.min(open, Math.max(0, Math.floor((itemLevel - 1) / 5))); return REGION_RESOURCE[STORY_REGIONS[i] as Exclude<RegionId, 'hub'>]; }
/** Preisfaktor der Seltenheit in der Schmiede */
export const rarityCost = (it: ItemInstance): number => 1 + rank(it.rarity) * 0.35;
/** Kosten der Schmiedestufe `n` (1..10). */
export function upgradeStepCost(it: ItemInstance, n: number, p?: ProfileSave): Cost {
  const f = n * pace().forge.cost * (1 + Math.max(0, n - 5) * pace().forge.late) * (1 + it.itemLevel * 0.06) * rarityCost(it), out: Cost = { gold: Math.round(18 * f), essence: Math.round(2 * f) };
  if (n >= 4) out[regionalFor(it.itemLevel, p)] = Math.round((n - 2) * rarityCost(it)); if (n >= 7) out.shards = (n - 6) * 2; return out;
}
/** Anteil von Gold, Essenz und Splittern der Aufwertung, den Zerlegen zurückgibt – Umsteigen auf bessere Funde soll sich lohnen. */
export const UPGRADE_REFUND = 0.6;
/** Was im Stück selbst steckt, ohne Schmiedestufen. Eine Gabe vom Altar ist nichts wert. */
function matter(it: ItemInstance): Cost {
  if (it.gift) return {}; const out: Cost = { essence: Math.round(ESSENCE[it.rarity] * (1 + it.itemLevel * 0.02) * (1 + traitWorth(it) * 0.01)) };
  if (SHARDS[it.rarity]) out.shards = SHARDS[it.rarity]; if (rank(it.rarity) >= 2) out[regionalFor(it.itemLevel)] = rank(it.rarity) - 1; return out;
}
export function salvageValue(it: ItemInstance): Cost {
  let out = matter(it);
  let spent: Cost = {}; for (let n = 1; n <= it.upgrade; n++) spent = addCost(spent, upgradeStepCost(it, n));
  for (const r of ['gold', 'essence', 'shards'] as const) { const v = Math.floor((spent[r] ?? 0) * UPGRADE_REFUND); if (v) out = addCost(out, { [r]: v }); } return out;
}
function take(c: CharacterSave, uids: string[]): { items: ItemInstance[]; error: string | null } {
  const want = new Set(uids), found = c.inventory.filter((i) => want.has(i.uid)), items = found.filter((i) => !i.locked);
  if (!items.length) return { items, error: found.length ? 'Gesperrte Gegenstände sind geschützt' : c && Object.values(c.equipment).some((i) => i && want.has(i.uid)) ? 'Lege den Gegenstand zuerst ab' : 'Gegenstand nicht gefunden' };
  const gone = new Set(items); c.inventory = c.inventory.filter((i) => !gone.has(i)); return { items, error: null };
}
const pieces = (n: number) => (n === 1 ? '1 Gegenstand' : `${n} Gegenstände`);
export const salvage = (uids: string[]): MetaAction => (p, c) => {
  const { items, error } = take(c, uids); if (error) return fail(error);
  const gain = items.reduce<Cost>((s, i) => addCost(s, salvageValue(i)), {}); grant(p, gain); count(p, 'salvaged', items.length);
  return done(`${pieces(items.length)} zerlegt: ${costText(gain) || 'kein Ertrag'}`);
};
export const sell = (uids: string[]): MetaAction => (p, c) => {
  const { items, error } = take(c, uids); if (error) return fail(error);
  const gold = items.reduce((s, i) => s + sellValue(i), 0); grant(p, { gold }); return done(`${pieces(items.length)} verkauft: ${costText({ gold }) || 'kein Gold'}`);
};
