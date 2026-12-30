/**
 * Beute über den ganzen ersten Durchgang im Kapiteltempo: Level 1 bis zum Herzen der Eclipse, mit den echten Aufträgen der Kapitel, echten Beutewürfen und echten Spielstand-Aktionen.
 * Nur der Kampf ist ein Modell: Umfang je Auftragsart aus 258 Bot-Läufen auf echten Karten (`SCOPE`), Ausgang nach der Stärke des Helden (`odds`).
 * Ausgabe: `PASSAGE=1 npx vitest run tests/meta.passage.test.ts`.
 */
import './meta.helpers';
import { runState } from './meta.helpers';
import { setupFor } from './helpers';
import { fresh, manage } from './meta.sim';
import type { ClassId, EquipSlot, Rarity, RegionId, ResourceId } from '../src/contracts/ids';
import { BUILDING_IDS, EQUIP_SLOTS, EXPEDITION_REGIONS, RARITIES, RESOURCE_IDS, REGION_RESOURCE } from '../src/contracts/ids';
import type { CharacterSave, ItemInstance, ProfileSave } from '../src/contracts/meta';
import type { QuestKind } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';
import { CHAPTERS } from '../src/data/chapters';
import { giftAmount, giftResource, QUEST_KIND } from '../src/data/chapters/kinds';
import { rank } from '../src/data/items';
import { SETS } from '../src/data/legendaries';
import { SANCTUARY } from '../src/data/sanctuary';
import { rollChest, rollDrops, rollItem } from '../src/sim/loot';
import { Regions, Talents } from '../src/sim/registry';
import * as A from '../src/meta/actions';
import { chapterView } from '../src/meta/chapters';
import { seedIds, seedMeta } from '../src/meta/common';
import { newCharacter, newProfile } from '../src/meta/profile';
import { upgradeStepCost } from '../src/meta/inventory';
import { completeProlog } from '../src/meta/prolog';
import { buildSetup, finalStats } from '../src/meta/setup';
import { rating } from '../src/meta/stats';

/** Gemessen: Gegner, Eliten, Truhen der Stufen 1 und 2, Erfahrung auf Gebietslevel 1 (nachgemessen an 1.176 gewonnenen Läufen ganzer Laufbahnen auf den eigenen Karten je Auftrag, tests/quests.career.ts), Rohstoffe aus Vorkommen. Die Truhe am Ende öffnet ein Mensch immer. */
const SCOPE: Record<QuestKind, { foes: number; elites: number; chests: [number, number]; xp: number; ore: number }> = {
  traces: { foes: 62, elites: 3, chests: [0.3, 0.4], xp: 870, ore: 16 }, free: { foes: 58, elites: 3.3, chests: [0.4, 0.4], xp: 690, ore: 16 }, seals: { foes: 71, elites: 2.8, chests: [0.2, 0.5], xp: 625, ore: 16 }, hunt: { foes: 43, elites: 2, chests: [0.4, 0.6], xp: 550, ore: 16 }, boss: { foes: 40, elites: 3, chests: [0.3, 0.8], xp: 1005, ore: 18 },
  own: { foes: 60, elites: 2, chests: [0.3, 0.3], xp: 800, ore: 16 },
  escort: { foes: 72, elites: 1.6, chests: [0.6, 0], xp: 605, ore: 16 }, hold: { foes: 62, elites: 3.3, chests: [0.3, 0.4], xp: 1060, ore: 16 }, salvage: { foes: 75, elites: 2.6, chests: [0.2, 0.3], xp: 850, ore: 16 }, dark: { foes: 80, elites: 3.9, chests: [0.3, 1.6], xp: 875, ore: 16 }, door: { foes: 62, elites: 3, chests: [0.3, 0.4], xp: 950, ore: 16 }, light: { foes: 55, elites: 1.6, chests: [0.4, 0.2], xp: 900, ore: 16 }, bell: { foes: 60, elites: 1.6, chests: [0.4, 0.2], xp: 900, ore: 16 }, dawn: { foes: 60, elites: 1.6, chests: [0.4, 0.2], xp: 900, ore: 16 }, sled: { foes: 75, elites: 2.6, chests: [0.2, 0.3], xp: 850, ore: 16 }, captain: { foes: 34, elites: 1, chests: [0.1, 0.2], xp: 900, ore: 16 }, pilot: { foes: 60, elites: 2.5, chests: [0.3, 0.5], xp: 900, ore: 16 },
};
const CROWD: Partial<Record<RegionId, number>> = { woods: 1.2, valtheris: 1.05, sanctum: 1.25, ashlands: 0.9, citadel: 0.65 };
/** Stunden je Lauf samt Zuflucht (docs/FORTSCHRITT.md, geschätzt) */
export const RUN_HOURS = { free: 18.5 / 60, story: 24 / 60, boss: 20 / 60 };
export const HOUR_OF_PROLOG = 0.3;

export interface Leg {
  n: number; /** Spielstunden bei der Rückkehr, geschätzt */ h: number; region: RegionId; stage: number; kind: QuestKind; step: 'free' | 'story' | 'boss'; areaLevel: number; level: number; win: boolean; damage: number; toughness: number;
  finds: number; rarity: number[]; /** Zuwachs an Schaden und Zähigkeit durch den besten Fund in Prozent, so wie das Gepäck ihn zeigt */ raw: number; /** derselbe, wenn er auf eine Stufe unter das Getragene geschmiedet ist */ gain: number; /** Plätze, die danach ein Fund dieses Laufs füllt */ wore: number; /** so viel stärker macht ihn alles, was er nach der Pause neu trägt (Fund, Kauf, Schmiede), bei gleicher Schmiedestufe und gleichem Level, in Prozent */ lift: number; /** Einzelstücke und Set-Teile dieses Laufs */ named: string[]; /** erstmals gefundene Grundformen */ fresh: number;
  /** Händler, Schmiede, Bau, Heiligtum, Fähigkeit in der Pause danach */ bought: number; crafted: number; /** bestellte Set-Teile */ ordered: number; forged: number; built: number; ranks: number; learned: number;
  /** nach der Pause */ left: Record<ResourceId, number>; income: Partial<Record<ResourceId, number>>; /** Gepäck, wenn man nie aufräumt / wenn man nur Einzelstücke, Sets und Episches der letzten fünf Level behält */ hoard: number; kept: number; /** meiste Teile eines Sets, die man besitzt */ setParts: number;
}
export interface Passage { cls: ClassId; p: ProfileSave; c: CharacterSave; log: Leg[]; /** Einzelstücke und Set-Teile in der Reihenfolge des Fundes */ named: { id: string; n: number; how: 'find' | 'market' | 'craft' }[] }
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0), worn = (c: CharacterSave) => Object.values(c.equipment).filter((i): i is ItemInstance => !!i);
const nameOf = (i: ItemInstance) => (i.legendary?.id ?? (i.setId ? `${i.setId}:${i.slot}` : null));
/** Stärke gegenüber einem Gebiet dieses Levels; 1 = wie Level 1 in den Wäldern */
export function against(p: ProfileSave, c: CharacterSave, level: number) {
  const k = 1 + (level - 1) * 0.12, a = rating(finalStats(buildSetup(p, c)), level, c.classId), b = rating(finalStats(buildSetup(newProfile(), newCharacter('x', c.classId))), 1, c.classId); return { damage: a.damage / b.damage / k, toughness: a.toughness / b.toughness / k };
}
const learn = (p: ProfileSave, c: CharacterSave, spec: string) => { for (let i = 0; i < 40 && c.talentPoints; i++) { const t = Talents.all().filter((x) => x.classId === c.classId).sort((a, b) => Number(b.spec === spec) - Number(a.spec === spec) || a.row - b.row).find((x) => ['available', 'learned'].includes(A.talentStatus(c, x.id).state)); if (!t || !A.learnTalent(t.id)(p, c).ok) break; } };

/** Fehlt für einen Ausbau nur ein Rohstoff, tauscht ein Spieler ihn im Heiligtum ein. */
function barter(p: ProfileSave, c: CharacterSave) {
  for (const b of BUILDING_IDS) {
    const cost = A.buildingCost(p, b); if (!cost || (cost.gold ?? 0) > p.resources.gold) continue;
    for (const r of RESOURCE_IDS) for (const from of RESOURCE_IDS) { const lack = (cost[r] ?? 0) - p.resources[r], spare = p.resources[from] - (cost[from] ?? 0); if (r === 'gold' || from === 'gold' || lack <= 0 || spare <= 0 || !A.exchangeable(p, r)) continue; const amount = Math.min(Math.floor(spare * 0.7), Math.ceil(lack / (A.exchangeYield(p, from, r, 10000) / 10000))); if (amount > 0) A.exchange(from, r, amount)(p, c); }
    A.upgradeBuilding(b)(p, c);
  }
}
/** Kauft, was nach dem Nachschmieden spürbar besser wäre und höchstens drei Fünftel des Goldes kostet; `manage` selbst greift nur bei riesigen Sprüngen zu. */
function shop(p: ProfileSave, c: CharacterSave) {
  A.marketOffers(p, c).forEach((o, i) => { if (o.sold || o.price > p.resources.gold * 0.6) return; const d = A.compareItem(p, c, { ...o.item, upgrade: Math.max(0, (c.equipment[A.targetSlot(c, o.item)!]?.upgrade ?? 0) - 1) }); if (d && d.damage + d.toughness * 0.7 >= 3) A.buyMarketItem(i)(p, c); });
}
/** Stellt ab der zweiten Ausbaustufe der Schmiede her, was am schwächsten Platz fehlt, solange höchstens die Hälfte der Vorräte draufgeht. */
function forgeNew(p: ProfileSave, c: CharacterSave): number {
  const rarity = A.maxCraftRarity(p); if (rank(rarity) < rank('epic')) return 0; const cost = A.craftCost(p, rarity); if (!cost || RESOURCE_IDS.some((r) => (cost[r] ?? 0) > p.resources[r] * 0.5)) return 0;
  const weak = worn(c).sort((a, b) => a.itemLevel + rank(a.rarity) * 5 - (b.itemLevel + rank(b.rarity) * 5))[0]; if (!weak || weak.itemLevel + rank(weak.rarity) * 5 >= A.craftLevel(p, c) + rank(rarity) * 5) return 0;
  return A.craftItem({ slot: weak.slot, weapon: weak.weapon, rarity })(p, c).ok ? 1 : 0;
}
/** Was besondere Wirkungen wert sind, die der Werteblock nicht zeigt: vorsichtige Pauschalen nach docs/BEUTE-KAMPF.md, in Prozent */
const EFFECT = { legendary: 5, mythic: 8, set4: 8 };
type Gear = CharacterSave['equipment'];
/** Stärke mit dieser Ausrüstung in Prozentpunkten: Schaden, sieben Zehntel Zähigkeit, besondere Wirkungen */
function might(p: ProfileSave, c: CharacterSave, gear: Gear, base: { damage: number; toughness: number }): number {
  const r = rating(finalStats(buildSetup(p, { ...c, equipment: gear }, true)), c.level, c.classId), items = Object.values(gear).filter((i) => !!i), sets = new Map<string, number>(), once = new Set<string>(); let extra = 0;
  for (const i of items) { if (i.setId) sets.set(i.setId, (sets.get(i.setId) ?? 0) + 1); if (i.legendary && !once.has(i.legendary.id)) { once.add(i.legendary.id); extra += i.rarity === 'mythic' ? EFFECT.mythic : EFFECT.legendary; } } for (const n of sets.values()) if (n >= 4) extra += EFFECT.set4;
  return (r.damage / base.damage - 1) * 100 + (r.toughness / base.toughness - 1) * 70 + extra;
}
const ratingOf = (p: ProfileSave, c: CharacterSave) => rating(finalStats(buildSetup(p, c, true)), c.level, c.classId);
/** Letzte Prüfung vor dem Aufbruch: `manage` zählt jede geänderte Wirkung als Gewinn, auch eine verlorene. Hier entscheidet der Nutzen samt Wirkung, bei gleicher Schmiedestufe. */
function dress(p: ProfileSave, c: CharacterSave) {
  for (let i = 0; i < 12; i++) {
    const base = ratingOf(p, c), now = might(p, c, c.equipment, base); let best: { uid: string; slot: EquipSlot; v: number } | null = null;
    for (const it of c.inventory) { if (!A.canEquip(c, it) || (rank(it.rarity) < rank('rare') && c.level > 8)) continue; for (const slot of it.slot === 'ring' ? (['ring1', 'ring2'] as const) : [it.slot as EquipSlot]) { const v = might(p, c, { ...c.equipment, [slot]: { ...it, upgrade: Math.max(it.upgrade, (c.equipment[slot]?.upgrade ?? 0) - 1) } }, base) - now; if (v > (best?.v ?? 0.8)) best = { uid: it.uid, slot, v }; } }
    if (!best) return; A.equip(best.uid, best.slot)(p, c);
  }
}
/** Legt Set-Teile gemeinsam an, wenn vier zusammen mehr bringen als das Getragene; wer ein Set voll hat, sieht das im Spiel. */
function outfit(p: ProfileSave, c: CharacterSave) {
  const base = ratingOf(p, c), now = might(p, c, c.equipment, base);
  for (const s of SETS) {
    const own = [...worn(c), ...c.inventory].filter((i) => i.setId === s.id), best = s.pieces.map((x) => own.filter((i) => i.slot === x.slot).sort((a, b) => b.itemLevel - a.itemLevel)[0]); if (best.some((b) => !b)) continue;
    const gear: Gear = { ...c.equipment }, want = best.map((b) => { const slot = A.targetSlot(c, b!)!; gear[slot] = { ...b!, upgrade: Math.max(b!.upgrade, (c.equipment[slot]?.upgrade ?? 0) - 1) }; return { slot, uid: b!.uid }; }).filter((x) => c.equipment[x.slot]?.uid !== x.uid);
    if (want.length && might(p, c, gear, base) > now + 1) { A.wearAll(want)(p, c); return; }
  }
}
/** Was es am Ende noch zu bauen, zu lernen und zu schmieden gibt */
export function openWishes(p: ProfileSave, c: CharacterSave) {
  const need: Partial<Record<ResourceId, number>> = {}, add = (k: Partial<Record<ResourceId, number>> | null) => { for (const r of RESOURCE_IDS) if (k?.[r]) need[r] = (need[r] ?? 0) + k[r]!; }, q = structuredClone(p);
  for (const b of BUILDING_IDS) while (q.hub.buildings[b] < 3) { add(A.buildingCost(q, b)); q.hub.buildings[b]++; }
  for (const s of SANCTUARY) if (!s.group) for (let r = (p.hub.sanctuary[s.id] ?? 0) + 1; r <= s.maxRank; r++) add(s.cost(r));
  for (const i of worn(c)) for (let n = i.upgrade + 1; n <= 10; n++) add(upgradeStepCost(i, n, p)); return need;
}

/** Bestellt ein Set-Teil, sobald es bezahlbar ist: erst Fehlendes, dann Veraltetes, das er trägt. */
function order(p: ProfileSave, c: CharacterSave): number {
  const cost = A.commissionCost(p), mine = new Set(worn(c).flatMap((i) => (i.setId ? [`${i.setId}:${i.slot}`] : []))), list = A.commissions(p, c), x = list.find((k) => k.own === null) ?? list.find((k) => mine.has(`${k.set.id}:${k.slot}`));
  return x && cost && RESOURCE_IDS.every((r) => (cost[r] ?? 0) <= p.resources[r] * 0.8) && A.commissionPiece({ set: x.set.id, slot: x.slot })(p, c).ok ? 1 : 0;
}
/** Eine Pause am Feuer: einkaufen, anlegen, bauen, lernen, schmieden, wie ein vernünftiger Spieler */
export function tend(p: ProfileSave, c: CharacterSave, spec: string, note: (made: ItemInstance) => void = () => {}): { ordered: number; crafted: number; mine: string[] } {
  // Wer sammelt, behält Einzelstücke, Set-Teile und frisches Episches
  const mine: string[] = []; for (const i of c.inventory) i.locked = rank(i.rarity) >= rank('legendary') || (i.rarity === 'epic' && i.itemLevel >= c.level - 5);
  const ordered = order(p, c); if (ordered) mine.push(c.inventory.at(-1)!.uid);
  shop(p, c); manage(p, c); barter(p, c); const crafted = forgeNew(p, c); if (crafted) { const made = c.inventory.at(-1)!; note(made); mine.push(made.uid); manage(p, c); } outfit(p, c); dress(p, c); learn(p, c, spec); return { ordered, crafted, mine };
}
export function liftOf(p: ProfileSave, c: CharacterSave, old: Gear): number {
  const was: Gear = {}; let changed = false; for (const s of EQUIP_SLOTS) { const a = old[s], b = c.equipment[s]; if (a?.uid !== b?.uid) changed = true; if (a) was[s] = { ...a, upgrade: b?.upgrade ?? a.upgrade }; } if (!changed) return 0;
  const base = ratingOf(p, { ...c, equipment: was }); return might(p, c, c.equipment, base) - might(p, c, was, base);
}
export function passage(o: { cls: ClassId; seed: number; /** höchstens so viele Läufe */ runs?: number; skill?: number; /** hält vor diesem Lauf an, etwa vor einem Boss */ until?: (p: ProfileSave, next: { region: RegionId; step: string; level: number }) => boolean }): Passage {
  seedMeta(o.seed); seedIds(o.seed); const rng = new Rng(o.seed * 7 + 1), p = newProfile(), c = newCharacter('Reise', o.cls), log: Leg[] = [], named: Passage['named'] = [], seen = new Set<string>(); p.characters.push(c); p.activeCharacter = c.id; completeProlog(p, c);
  const spec = Talents.all().find((t) => t.classId === o.cls)!.spec; let h = HOUR_OF_PROLOG, hoard = c.inventory.length;
  const note = (how: 'find' | 'market' | 'craft', n: number, items: ItemInstance[]) => items.forEach((i) => { const id = nameOf(i); if (id && rank(i.rarity) >= rank('legendary')) named.push({ id, n, how }); });
  const rest = (n: number) => {
    const s = p.story.flags, was = { built: sum(p.hub.buildings), ranks: sum(p.hub.sanctuary), learned: c.unlockedAbilities.length, bought: s.n_bought ?? 0, forged: s.n_forged ?? 0 }, had = new Set([...worn(c), ...c.inventory].map((i) => i.uid));
    const { ordered, crafted, mine } = tend(p, c, spec, (made) => note('craft', n, [made])); mine.forEach((u) => had.add(u)); note('market', n, [...worn(c), ...c.inventory].filter((i) => !had.has(i.uid)));
    return { built: sum(p.hub.buildings) - was.built, ranks: sum(p.hub.sanctuary) - was.ranks, learned: c.unlockedAbilities.length - was.learned, bought: (s.n_bought ?? 0) - was.bought, forged: (s.n_forged ?? 0) - was.forged, crafted, ordered };
  };
  rest(0);
  for (let n = 1; n <= (o.runs ?? 170) && !p.story.bosses.eclipse_heart; n++) {
    const region = [...EXPEDITION_REGIONS].reverse().find((r) => p.story.unlockedRegions.includes(r) && !chapterView(p, r)!.done) ?? 'citadel', view = chapterView(p, region)!, offer = view.step!.due ? view.offers[0]! : rng.pick(view.offers), q = offer.spec, s = SCOPE[q.kind]; if (o.until?.(p, { region, step: q.step, level: q.level })) break;
    const e = against(p, c, q.level), x = Math.min(e.damage, 3) ** 0.5 * Math.min(e.toughness, 3) ** 0.5 * (o.skill ?? 1), win = rng.chance(Math.min(0.97, Math.max(0.05, 0.86 + (x - 1) * 0.7))), part = win ? 1 : rng.range(0.35, 1);
    const w = fresh(region, 'wanderer', rng.int(1, 1e9)); w.state.spec = { ...w.state.spec, quest: q }; const a = w.addPlayer({ ...setupFor(o.cls), ...buildSetup(p, c) }), some = (k: number) => Math.floor(k * part) + (rng.chance((k * part) % 1) ? 1 : 0), times = (k: number, f: () => void) => { for (let i = some(k); i > 0; i--) f(); };
    times(s.foes * (CROWD[region] ?? 1), () => rollDrops(w, 'lost', a.x, a.z, 'normal')); times(s.elites, () => rollDrops(w, 'lost', a.x, a.z, 'elite')); times(s.chests[0], () => rollChest(w, a.id, 1, a.x, a.z)); times(s.chests[1], () => rollChest(w, a.id, 2, a.x, a.z));
    const loot = w.lootOf(a.id), give = (r: ResourceId, k: number) => { loot.resources[r] = (loot.resources[r] ?? 0) + k; };
    if (win) { const g = QUEST_KIND[q.kind].gift; if (q.kind === 'boss') { rollDrops(w, 'hollow_stag', a.x, a.z, 'boss'); rollChest(w, a.id, 4, a.x, a.z); } else { rollChest(w, a.id, 3, a.x, a.z); if (q.kind === 'hunt' && q.step === 'story') rollChest(w, a.id, 3, a.x, a.z); } if (g === 'find') loot.items.push(rollItem(w, a, { min: 'rare', fit: true })); else if (g) give(giftResource(g, region), giftAmount(g, q.level)); }
    for (const k of w.state.pickups) if (k.item) loot.items.push(k.item); else if (k.resource) give(k.resource, k.amount);
    give(REGION_RESOURCE[region as 'woods'], Math.round(s.ore * part)); loot.xp = Math.round(s.xp * part * (1 + (q.level - 1) * 0.14)); loot.kills = Math.round((s.foes + s.elites) * part);
    const before = c.level, run = runState({ region, cleared: Math.round(6 * part), time: 870 }); run.quest = { ...q, done: win ? 3 : 0, need: 3, complete: win, marks: [], what: '' }; if (win && q.kind === 'boss') run.bossDown = true;
    const summary = A.applyRunResult(p, c, run, loot, win); h += RUN_HOURS[q.step];
    const kept = summary.itemsKept, worth = (i: ItemInstance) => { const d = A.compareItem(p, c, i); return d ? d.damage + d.toughness * 0.7 : 0; }, even = (i: ItemInstance) => ({ ...i, upgrade: Math.max(i.upgrade, (c.equipment[A.targetSlot(c, i)!]?.upgrade ?? 0) - 1) }), raw = kept.map(worth), gains = kept.map((i) => worth(even(i))), news = kept.filter((i) => !seen.has(i.baseId)).length; kept.forEach((i) => seen.add(i.baseId)); note('find', n, kept); hoard += kept.length;
    const mine = new Set(kept.map((i) => i.uid)), old = structuredClone(c.equipment), did = rest(n), lift = liftOf(p, c, old), all = [...worn(c), ...c.inventory], sets = new Map<string, Set<string>>(); for (const i of all) if (i.setId) sets.set(i.setId, (sets.get(i.setId) ?? new Set()).add(i.slot));
    log.push({ n, h, region, stage: view.stage, kind: q.kind, step: q.step, areaLevel: q.level, level: before, win, ...e, finds: kept.length, rarity: RARITIES.map((r) => kept.filter((i) => i.rarity === r).length), raw: Math.max(0, ...raw), gain: Math.max(0, ...gains), lift, wore: worn(c).filter((i) => mine.has(i.uid)).length, named: kept.filter((i) => rank(i.rarity) >= rank('legendary')).map((i) => nameOf(i)!).filter(Boolean), fresh: news, ...did, left: { ...p.resources }, income: { ...summary.kept }, hoard, kept: c.inventory.length, setParts: Math.max(0, ...[...sets.values()].map((v) => v.size)) });
  }
  return { cls: o.cls, p, c, log, named };
}
/** längste Strecke von Läufen, in denen `ok` nie gilt */
export const drought = (log: readonly Leg[], ok: (l: Leg) => boolean): number => { let best = 0, now = 0; for (const l of log) { now = ok(l) ? 0 : now + 1; best = Math.max(best, now); } return best; };
export type { Rarity };
