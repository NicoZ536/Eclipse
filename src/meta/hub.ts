/** Heimatbasis: Gebäude, Schmiede, Händler, Heiligtum, Tausch. */
import type { BuildingId, Rarity, ResourceId, WeaponType } from '../contracts/ids';
import { BUILDING_IDS, CLASS_WEAPONS, EXPEDITION_REGIONS, RARITIES, RARITY_NAME, REGION_RESOURCE, RESOURCE_IDS, RESOURCE_NAME } from '../contracts/ids';
import type { CharacterSave, ItemInstance, MetaAction, ProfileSave } from '../contracts/meta';
import { Rng, hash2, hashString } from '../core/rng';
import { ITEM_SLOT_TYPES, MAX_UPGRADE, findBase, generateItem, rank, rollAffix } from '../data/items';
import { formatStat } from '../data/affixes';
import { findTrait, rollTrait, traitPower, traitAmount, traitsOf } from '../data/traits';
import { SETS, type SetDef } from '../data/legendaries';
import { pace } from '../data/pace';
import { SANCTUARY, findSanctuary, type SanctuaryDef } from '../data/sanctuary';
import { type Cost, activeCharacter, canAfford, costText, count, done, fail, findItem, grant, metaRng, newId, pay } from './common';
import { INVENTORY_CAP, canEquip, rarityCost as tier, regionalFor, sellValue, upgradeStepCost } from './inventory';
import { elementsOf, wantsOf } from './setup';

// ---------------------------------------------------------------- Gebäude
export const MAX_BUILDING = 3;
export const BUILDING_NAME: Record<BuildingId, string> = { smithy: 'Schmiede', archive: 'Archiv', sanctuary: 'Heiligtum', market: 'Händler', training: 'Trainingsplatz', portal: 'Portal' };
/** Grundkosten; das Tempo setzt data/pace.ts. */
export const BUILDING_COST: Record<BuildingId, [Cost, Cost, Cost]> = {
  smithy: [{ gold: 600, moonwood: 20 }, { gold: 2000, essence: 120, valtherite: 35, moonwood: 30 }, { gold: 5000, essence: 350, emberglass: 45, shards: 30 }],
  archive: [{ gold: 450, essence: 60, moonwood: 15 }, { gold: 1600, essence: 180, valtherite: 25, tidepearl: 20 }, { gold: 4200, essence: 450, voidcore: 20, shards: 25 }],
  sanctuary: [{ gold: 450, essence: 90, moonwood: 15 }, { gold: 1500, essence: 220, tidepearl: 35 }, { gold: 4000, essence: 550, emberglass: 25, shards: 30 }],
  market: [{ gold: 700, moonwood: 25 }, { gold: 2200, valtherite: 40, moonwood: 20 }, { gold: 5500, tidepearl: 40, emberglass: 25, shards: 20 }],
  training: [{ gold: 500, moonwood: 20 }, { gold: 1600, valtherite: 30, essence: 90 }, { gold: 4000, emberglass: 40, essence: 280, shards: 20 }],
  portal: [{ gold: 700, essence: 60, valtherite: 15 }, { gold: 2400, essence: 200, tidepearl: 30, shards: 10 }, { gold: 5500, essence: 500, voidcore: 25, shards: 35 }],
};
/** Wirkung jeder Stufe 0..3 in Worten. */
export const BUILDING_EFFECT: Record<BuildingId, [string, string, string, string]> = {
  smithy: ['Zerlegen, verstärken bis +3, Ungewöhnliches herstellen.', 'Verstärken bis +5, Eigenschaften ersetzen, Seltenes herstellen.', 'Verstärken bis +8, Episches herstellen.', 'Verstärken bis +10, Legendäres herstellen.'],
  archive: ['Fähigkeiten bis Level 8 erlernen.', 'Fähigkeiten bis Level 14 und weitere ultimative Fähigkeiten, 10 % günstiger, +3 % Erfahrung.', 'Alle Fähigkeiten, 20 % günstiger, +6 % Erfahrung.', '30 % günstiger, +9 % Erfahrung.'],
  sanctuary: ['Erste Verbesserungen und Tausch mit hohem Verlust.', 'Weitere Ränge der Verbesserungen, besserer Tausch.', 'Höhere Ränge, Gelübde, besserer Tausch.', 'Alle Verbesserungen, bester Tausch.'],
  market: ['4 Angebote bis Selten.', '6 Angebote bis Episch.', '8 Angebote, 10 % günstiger.', '10 Angebote bis Legendär, 20 % günstiger.'],
  training: ['Begleiter wählen und kämpfen üben.', '+5 % Erfahrung, Zurücksetzen zum halben Preis.', '+10 % Erfahrung, Zurücksetzen kostenlos.', '+15 % Erfahrung.'],
  portal: ['Reise in freigeschaltete Gebiete.', '+5 % Vorräte bei einem Sieg, +7 % gerettete Vorräte bei einer Niederlage.', '+10 % Vorräte bei einem Sieg, +14 % gerettete Vorräte bei einer Niederlage.', '+15 % Vorräte bei einem Sieg, +21 % gerettete Vorräte bei einer Niederlage.'],
};
const paced = (c: Cost | undefined, i: number): Cost | null => { if (!c) return null; const out: Cost = {}; for (const k in c) { const r = k as ResourceId; out[r] = Math.round(c[r]! * pace().building[r === 'gold' ? 'gold' : 'goods'][i]!); } return out; };
export const buildingCost = (p: ProfileSave, id: BuildingId): Cost | null => paced(BUILDING_COST[id][p.hub.buildings[id]], p.hub.buildings[id]);
export const buildingInfo = (p: ProfileSave, id: BuildingId) => { const level = p.hub.buildings[id]; return { id, name: BUILDING_NAME[id], level, max: MAX_BUILDING, cost: buildingCost(p, id), current: BUILDING_EFFECT[id][level]!, next: BUILDING_EFFECT[id][level + 1] ?? null }; };
/** Lässt sich das Gebäude gerade ausbauen? */
export const canBuild = (p: ProfileSave, id: BuildingId): boolean => { const c = buildingCost(p, id); return !!c && canAfford(p, c); };
export const upgradeBuilding = (id: BuildingId): MetaAction => (p, c) => {
  if (!BUILDING_IDS.includes(id)) return fail('Unbekanntes Gebäude'); const cost = buildingCost(p, id); if (!cost) return fail('Vollständig ausgebaut');
  const no = pay(p, cost); if (no) return no; p.hub.buildings[id]++; if (id === 'market') restockMarket(p, c); return done(`${BUILDING_NAME[id]} auf Stufe ${p.hub.buildings[id]} ausgebaut`);
};

// ---------------------------------------------------------------- Schmiede
const MAX_FORGE = [3, 5, 8, MAX_UPGRADE], CRAFT_MAX: Rarity[] = ['uncommon', 'rare', 'epic', 'legendary'];
export const maxUpgrade = (p: ProfileSave): number => MAX_FORGE[p.hub.buildings.smithy]!;
export const maxCraftRarity = (p: ProfileSave): Rarity => CRAFT_MAX[p.hub.buildings.smithy]!;
export function itemUpgradeCost(p: ProfileSave, it: ItemInstance): Cost | null {
  return it.upgrade >= maxUpgrade(p) ? null : upgradeStepCost(it, it.upgrade + 1, p);
}
export const upgradeItem = (uid: string): MetaAction => (p, c) => {
  const at = findItem(c, uid); if (!at) return fail('Gegenstand nicht gefunden'); if (at.item.upgrade >= MAX_UPGRADE) return fail('Höchste Schmiedestufe erreicht');
  const cost = itemUpgradeCost(p, at.item); if (!cost) return fail('Dafür muss die Schmiede ausgebaut werden');
  const no = pay(p, cost); if (no) return no; at.item.upgrade++; count(p, 'forged'); return done(`${at.item.name} +${at.item.upgrade}`);
};
export function rerollCost(p: ProfileSave, it: ItemInstance): Cost | null {
  if (p.hub.buildings.smithy < 1 || !it.affixes.length) return null; const f = (1 + it.itemLevel * 0.05) * tier(it) * 1.3 ** Math.min(12, it.rerolls ?? 0);
  const out: Cost = { gold: Math.round(50 * f), essence: Math.round(8 * f) }; if (rank(it.rarity) >= 3) out.shards = Math.ceil((rank(it.rarity) - 2) * 1.15 ** Math.min(12, it.rerolls ?? 0)); return out;
}
/** Ersetzt ein Affix durch ein anderes, zufälliges. Jeder weitere Wurf am selben Gegenstand kostet mehr. */
export const rerollAffix = (uid: string, index: number): MetaAction => (p, c) => {
  const at = findItem(c, uid); if (!at) return fail('Gegenstand nicht gefunden'); const it = at.item; if (!it.affixes[index]) return fail('Keine Eigenschaft gewählt');
  const cost = rerollCost(p, it); if (!cost) return fail('Das geht erst ab Schmiede Stufe 1.'); const no = pay(p, cost); if (no) return no;
  const a = rollAffix(metaRng(), it.slot, it.itemLevel, it.rarity, it.classId ?? c.classId, it.affixes.map((x) => x.stat), elementsOf(c))!;
  it.affixes[index] = a; it.rerolls = (it.rerolls ?? 0) + 1; return done(`Neu: ${formatStat(a.stat, a.value)}`);
};
/** Ersetzt eine Prägung durch eine andere derselben Stufe. Preis und Zähler teilt sie sich mit den übrigen Eigenschaften. */
export const rerollTrait = (uid: string, index: number): MetaAction => (p, c) => {
  const at = findItem(c, uid); if (!at) return fail('Gegenstand nicht gefunden'); const it = at.item, traits = traitsOf(it); if (!traits[index]) return fail('Keine Prägung gewählt');
  const cost = rerollCost(p, it); if (!cost) return fail('Das geht erst ab Schmiede Stufe 1.'); const fresh = rollTrait(metaRng(), it.slot, it.rarity, { classId: it.classId ?? c.classId, elements: elementsOf(c) }, traits.map((t) => t.id));
  if (!fresh) return fail('Dafür gibt es keine andere Prägung'); const no = pay(p, cost); if (no) return no;
  it.traits = traits.map((t, i) => (i === index ? fresh : { ...t })); it.rerolls = (it.rerolls ?? 0) + 1; const def = findTrait(fresh.id)!; return done(`Neu: ${def.name}, ${traitAmount(def, fresh.value * traitPower(it.upgrade))}`);
};
const CRAFT_BASE: Record<Rarity, Cost | null> = {
  common: { gold: 30, essence: 4 }, uncommon: { gold: 75, essence: 12 }, rare: { gold: 180, essence: 30 }, epic: { gold: 480, essence: 80, shards: 10 }, legendary: { gold: 1500, essence: 240, shards: 50 }, mythic: null,
};
const CRAFT_REGIONAL: Record<Rarity, number> = { common: 0, uncommon: 0, rare: 6, epic: 14, legendary: 30, mythic: 0 };
/** Hergestelltes entspricht dem Charakterlevel, eine ausgebaute Schmiede legt etwas darauf. */
export const craftLevel = (p: ProfileSave, c: CharacterSave | null): number => (c?.level ?? 1) + p.hub.buildings.smithy;
export function craftCost(p: ProfileSave, r: Rarity): Cost | null {
  const base = CRAFT_BASE[r]; if (!base || rank(r) > rank(maxCraftRarity(p))) return null; const level = craftLevel(p, activeCharacter(p)), f = 1 + level * 0.05;
  const out: Cost = { gold: Math.round(base.gold! * f), essence: Math.round(base.essence! * f * pace().craft.essence) }; if (base.shards) out.shards = Math.round(base.shards * pace().craft.shards); if (CRAFT_REGIONAL[r]) out[regionalFor(level, p)] = CRAFT_REGIONAL[r]; return out;
}
/** Fundorte, deren Stücke der Schmied fertigt */
export const craftSources = (p: ProfileSave) => (p.hub.buildings.smithy >= 2 ? ['smithy', 'smithy2'] as const : ['smithy'] as const);
export const craftItem = (o: { slot: ItemInstance['slot']; weapon?: WeaponType; rarity: Rarity }): MetaAction => (p, c) => {
  if (!ITEM_SLOT_TYPES.includes(o.slot) || !RARITIES.includes(o.rarity)) return fail('Ungültige Auswahl');
  if (o.slot === 'weapon' && o.weapon && !CLASS_WEAPONS[c.classId].includes(o.weapon)) return fail('Diese Waffe kann deine Klasse nicht tragen');
  const cost = craftCost(p, o.rarity); if (!cost) return fail(o.rarity === 'mythic' ? 'Mythisches lässt sich nicht schmieden' : 'Dafür muss die Schmiede ausgebaut werden');
  if (c.inventory.length >= INVENTORY_CAP) return fail('Dein Gepäck ist voll'); const no = pay(p, cost); if (no) return no;
  const it = generateItem(metaRng(), { itemLevel: craftLevel(p, c), classId: c.classId, slot: o.slot, weapon: o.slot === 'weapon' ? o.weapon : undefined, rarity: o.rarity, elements: elementsOf(c), at: craftSources(p), ...(pace().chapters ? { begun: wantsOf(c).pieces } : {}) });
  c.inventory.push(it); count(p, 'crafted'); return done(`Geschmiedet: ${it.name} (${RARITY_NAME[it.rarity]})`);
};

/** Was der Schmied auf Bestellung fertigt: Teile begonnener Sets, die fehlen oder deutlich hinter dem eigenen Level liegen. Leer, solange es keine Auftragsarbeit gibt. */
export function commissions(p: ProfileSave, c: CharacterSave): { set: SetDef; slot: ItemInstance['slot']; name: string; baseId?: string; /** Level des besten eigenen Teils */ own: number | null }[] {
  const rule = pace().commission; if (!rule) return []; const level = craftLevel(p, c), best = new Map<string, number>(); for (const i of [...Object.values(c.equipment), ...c.inventory]) if (i?.setId) { const k = `${i.setId}:${i.slot}`; best.set(k, Math.max(best.get(k) ?? 0, i.itemLevel)); }
  const count = (s: SetDef) => s.pieces.filter((x) => best.has(`${s.id}:${x.slot}`)).length;
  return SETS.filter((s) => count(s) > 0).sort((a, b) => count(b) - count(a)).flatMap((s) => s.pieces.map((x) => ({ set: s, slot: x.slot, name: x.name, baseId: x.base, own: best.get(`${s.id}:${x.slot}`) ?? null }))).filter((x) => x.own === null || x.own <= level - rule.stale);
}
/** `null`: Die Schmiede ist noch nicht weit genug. */
export function commissionCost(p: ProfileSave): Cost | null {
  const rule = pace().commission; if (!rule || p.hub.buildings.smithy < rule.smithy) return null; const known = EXPEDITION_REGIONS.filter((r) => p.story.unlockedRegions.includes(r)), out: Cost = { gold: Math.round((rule.gold * (1 + craftLevel(p, activeCharacter(p)) * 0.05)) / 10) * 10, shards: rule.shards };
  known.forEach((r, i) => { out[REGION_RESOURCE[r as keyof typeof REGION_RESOURCE]] = Math.round((rule.goods * (i + 1) * 2) / (known.length * (known.length + 1))); }); return out; // spätere Gebiete tragen mehr, weil sich dort am meisten ansammelt
}
export const commissionPiece = (o: { set: string; slot: ItemInstance['slot'] }): MetaAction => (p, c) => {
  if (!commissions(p, c).some((x) => x.set.id === o.set && x.slot === o.slot)) return fail('Dieses Teil fertigt der Schmied gerade nicht'); const cost = commissionCost(p); if (!cost) return fail('Dafür muss die Schmiede ausgebaut werden');
  if (c.inventory.length >= INVENTORY_CAP) return fail('Dein Gepäck ist voll'); const no = pay(p, cost); if (no) return no;
  const it = generateItem(metaRng(), { itemLevel: craftLevel(p, c), classId: c.classId, set: o.set, slot: o.slot, elements: elementsOf(c), fit: wantsOf(c).traits });
  c.inventory.push(it); count(p, 'crafted'); return done(`Geschmiedet: ${it.name}`);
};

// ---------------------------------------------------------------- Händler
const OFFERS = [4, 6, 8, 10], MARKET_MAX: Rarity[] = ['rare', 'epic', 'epic', 'legendary'], DISCOUNT = [1, 1, 0.9, 0.8];
export type MarketOffer = ProfileSave['hub']['market']['items'][number];
/** Einkaufspreis liegt immer deutlich über Verkaufswert und Materialwert. */
const PRICE: Record<Rarity, number> = { common: 5, uncommon: 6, rare: 8, epic: 11, legendary: 14, mythic: 16 };
/** Kaufpreis vor dem Rabatt durch den Ausbau. */
export const buyPrice = (it: ItemInstance): number => sellValue(it) * PRICE[it.rarity];
function rollMarket(p: ProfileSave, c: CharacterSave, seed: number): MarketOffer[] {
  const rng = new Rng(hash2(seed, 0x3a7)), b = p.hub.buildings.market, weapon = c.equipment.weapon?.weapon;
  return Array.from({ length: OFFERS[b]! }, (_, i) => { const item = generateItem(rng, { itemLevel: Math.max(1, c.level + rng.int(-1, 1 + b)), classId: c.classId, luck: 0.3 + b * 0.35, min: i === 0 ? 'rare' : 'uncommon', max: MARKET_MAX[b], prefer: weapon, elements: elementsOf(c), at: b >= 2 ? ['market', 'market2'] : ['market'] }); return { item, price: Math.round(buyPrice(item) * DISCOUNT[b]!), sold: false }; });
}
/** Aktuelles Angebot. Solange nichts gekauft wurde, entsteht es deterministisch aus dem Startwert – die UI liest immer hierüber. */
export function marketOffers(p: ProfileSave, c: CharacterSave): MarketOffer[] {
  const m = p.hub.market; if (m.items.length && (m.owner ?? c.id) === c.id) return m.items;
  return m.others?.[c.id] ?? rollMarket(p, c, hash2(m.seed, hashString(c.id))); // eigenes, festes Angebot je Charakter
}
/** Neues Angebot (nach jedem Lauf und beim Erneuern). */
export function restockMarket(p: ProfileSave, c: CharacterSave) { p.hub.market.seed = metaRng().int(1, 2 ** 31); p.hub.market.items = rollMarket(p, c, p.hub.market.seed); p.hub.market.owner = c.id; delete p.hub.market.others; }
export const buyMarketItem = (index: number): MetaAction => (p, c) => {
  const list = marketOffers(p, c), o = list[index]; if (!o) return fail('Angebot nicht gefunden'); if (o.sold) return fail('Bereits verkauft'); if (!canEquip(c, o.item)) return fail('Passt nicht zu deiner Klasse'); if (c.inventory.length >= INVENTORY_CAP) return fail('Dein Gepäck ist voll');
  const no = pay(p, { gold: o.price }); if (no) return no; if (list !== p.hub.market.items) (p.hub.market.others ??= {})[c.id] = list; o.sold = true; c.inventory.push({ ...structuredClone(o.item), uid: findItem(c, o.item.uid) ? newId() : o.item.uid, isNew: true }); count(p, 'bought'); return done(`${o.item.name} gekauft`);
};
export const marketRefreshCost = (p: ProfileSave): Cost => ({ gold: 40 + 14 * (activeCharacter(p)?.level ?? 1) });
export const refreshMarket = (): MetaAction => (p, c) => { const no = pay(p, marketRefreshCost(p)); if (no) return no; restockMarket(p, c); return done('Es gibt neue Ware'); };

// ---------------------------------------------------------------- Heiligtum
/** Kosten des nächsten Rangs; null = Höchstrang. */
export function sanctuaryCost(p: ProfileSave, id: string): Cost | null { const d = findSanctuary(id), r = p.hub.sanctuary[id] ?? 0; return !d || r >= d.maxRank ? null : d.cost(r + 1); }
export interface SanctuaryEntry { def: SanctuaryDef; rank: number; cost: Cost | null; /** Grund der Sperre (Kosten ausgenommen) */ blocked: string | null; current: string | null; next: string | null }
export const sanctuaryList = (p: ProfileSave): SanctuaryEntry[] => SANCTUARY.map((def) => { const r = p.hub.sanctuary[def.id] ?? 0; return { def, rank: r, cost: sanctuaryCost(p, def.id), blocked: sanctuaryBlock(p, def), current: r ? def.desc(r) : null, next: r < def.maxRank ? def.desc(r + 1) : null }; });
function sanctuaryBlock(p: ProfileSave, d: SanctuaryDef): string | null {
  const r = p.hub.sanctuary[d.id] ?? 0; if (r >= d.maxRank) return d.group ? 'Dieses Gelübde gilt schon' : 'Höchster Rang erreicht';
  const need = d.building[r] ?? 0; return p.hub.buildings.sanctuary < need ? `Das geht erst ab Heiligtum Stufe ${need}.` : null;
}
export const buySanctuary = (id: string): MetaAction => (p) => {
  const d = findSanctuary(id); if (!d) return fail('Unbekannte Verbesserung'); const block = sanctuaryBlock(p, d); if (block) return fail(block);
  const no = pay(p, d.cost((p.hub.sanctuary[id] ?? 0) + 1)); if (no) return no;
  if (d.group) for (const o of SANCTUARY) if (o.group === d.group) delete p.hub.sanctuary[o.id];
  p.hub.sanctuary[id] = (p.hub.sanctuary[id] ?? 0) + 1; return done(d.group ? `${d.name} abgelegt` : `${d.name} – Rang ${p.hub.sanctuary[id]}`);
};

// ---------------------------------------------------------------- Tausch
const WORTH: Record<ResourceId, number> = { gold: 1, essence: 8, shards: 90, moonwood: 14, valtherite: 17, tidepearl: 20, emberglass: 24, voidcore: 30, wintersilver: 28, sunglass: 32, seaamber: 30, dawnamber: 32, bellbrass: 32 };
const EXCHANGE_RATE = [0.45, 0.55, 0.65, 0.75];
/** Ertrag eines Tauschs von `amount` Einheiten; 0 = zu wenig oder nicht möglich. */
export function exchangeYield(p: ProfileSave, from: ResourceId, to: ResourceId, amount: number): number { return from === to || amount <= 0 ? 0 : Math.floor((amount * WORTH[from] * EXCHANGE_RATE[p.hub.buildings.sanctuary]!) / WORTH[to] + 1e-9); }
/** Regionale Rohstoffe lassen sich erst eintauschen, wenn ihre Region offen ist. */
export const exchangeable = (p: ProfileSave, to: ResourceId): boolean => { /* auch Gebiete ausgeschalteter Etappen: Ihr Stoff bleibt unbekannt */ const r = (Object.keys(REGION_RESOURCE) as (keyof typeof REGION_RESOURCE)[]).find((x) => REGION_RESOURCE[x] === to); return !r || p.story.unlockedRegions.includes(r); };
export const exchange = (from: ResourceId, to: ResourceId, amount: number): MetaAction => (p) => {
  if (!RESOURCE_IDS.includes(from) || !RESOURCE_IDS.includes(to) || from === to || !Number.isInteger(amount) || amount < 1) return fail('Ungültiger Tausch');
  if (!exchangeable(p, to)) return fail(`${RESOURCE_NAME[to]} kennst du noch nicht`); const out = exchangeYield(p, from, to, amount); if (out < 1) return fail('Zu wenig für einen Tausch');
  const no = pay(p, { [from]: amount }); if (no) return no; grant(p, { [to]: out }); return done(`Erhalten: ${costText({ [to]: out })}`);
};
/** Waffentypen, die ein Charakter schmieden kann, und Bezeichnung der Basis – Hilfen für die Schmiede-Ansicht. */
export const craftWeapons = (c: CharacterSave): WeaponType[] => CLASS_WEAPONS[c.classId];
export const wearable = (c: CharacterSave, it: ItemInstance): boolean => canEquip(c, it) && !!findBase(it.baseId);
