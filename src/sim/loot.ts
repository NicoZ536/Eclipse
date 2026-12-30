/** Beute im Lauf: Würfe je Spieler (Gegner, Elite, Boss, Truhe, Rohstoffe) und Aufsammeln. */
import type { World } from './World';
import type { Actor, Pickup } from '../contracts/sim';
import type { DifficultyId, Rarity, ResourceId } from '../contracts/ids';
import { DIFFICULTY_IDS, REGION_RESOURCE } from '../contracts/ids';
import { LANDS } from '../data/lands';
import type { ItemSlotType } from '../contracts/meta';
import { dist } from '../core/math';
import type { generateItem, rank } from '../data/items';
import type { foundWeapon } from '../data/prolog/reward';
import { pace } from '../data/pace';
import { GRIT } from '../data/stages';
import type { Source } from '../data/items/sources';
import type { RegionId } from '../contracts/ids';
import { DIFFICULTY } from './world/director';
import { fv } from './combat/effects';
import { usedElements } from './elements';
import { partyOf } from './party';
import { Regions } from './registry';

/**
 * Die Schmiede der Fundstücke meldet sich an (./content). Fest eingebunden zöge sie alle Gegenstände samt Bildern in den Helfer, der nur Karten baut (app/charts.worker).
 */
interface Forge { generateItem: typeof generateItem; rank: typeof rank; /** Waffe der ersten Mission */ foundWeapon: typeof foundWeapon }
let forge: Forge | null = null; export const useForge = (f: Forge) => { forge = f; };
export const smith = (): Forge => { if (!forge) throw new Error('Gegenstände fehlen: Vor dem ersten Lauf muss sim/content geladen sein.'); return forge; };

export type LootRank = 'normal' | 'elite' | 'boss';
/** Fundglück je Schwierigkeitsgrad: bessere Seltenheiten statt bloß mehr Gegenstände. */
export const DIFFICULTY_LUCK: Record<DifficultyId, number> = { wanderer: 0, veteran: 0.4, nightmare: 0.9, eclipse: 1.6 };

type Range = [number, number];
interface Table {
  gold: Range; goldChance: number; essence: Range; essenceChance: number; shards: Range; shardChance: number; regional: Range; regionalChance: number;
  /** Wahrscheinlichkeit je möglichem Gegenstand */ items: number[]; min: Rarity; luck: number; health: number; potion: number;
}
export const TABLES: Record<LootRank | 'chest1' | 'chest2' | 'chest3' | 'chest4', Table> = {
  normal: { gold: [5, 10], goldChance: 0.45, essence: [1, 2], essenceChance: 0.2, shards: [0, 0], shardChance: 0, regional: [1, 2], regionalChance: 0.14, items: [0.045], min: 'common', luck: 0.2, health: 0.08, potion: 0.005 },
  elite: { gold: [25, 40], goldChance: 1, essence: [5, 8], essenceChance: 1, shards: [1, 1], shardChance: 0.4, regional: [2, 4], regionalChance: 1, items: [1, 0.2], min: 'uncommon', luck: 0.5, health: 0.6, potion: 0.15 },
  boss: { gold: [130, 190], goldChance: 1, essence: [22, 32], essenceChance: 1, shards: [3, 5], shardChance: 1, regional: [9, 13], regionalChance: 1, items: [1, 1, 1, 0.4], min: 'rare', luck: 0.8, health: 1, potion: 1 },
  chest1: { gold: [30, 50], goldChance: 1, essence: [3, 5], essenceChance: 1, shards: [1, 1], shardChance: 0.1, regional: [2, 4], regionalChance: 0.7, items: [1, 0.2], min: 'common', luck: 0.4, health: 0.4, potion: 0.1 },
  chest2: { gold: [60, 95], goldChance: 1, essence: [7, 11], essenceChance: 1, shards: [1, 2], shardChance: 0.6, regional: [4, 7], regionalChance: 1, items: [1, 0.7], min: 'uncommon', luck: 0.5, health: 0.5, potion: 0.25 },
  chest3: { gold: [110, 160], goldChance: 1, essence: [14, 20], essenceChance: 1, shards: [2, 3], shardChance: 1, regional: [7, 10], regionalChance: 1, items: [1, 1, 0.4], min: 'rare', luck: 0.8, health: 0.5, potion: 0.5 },
  chest4: { gold: [150, 220], goldChance: 1, essence: [20, 28], essenceChance: 1, shards: [3, 4], shardChance: 1, regional: [10, 14], regionalChance: 1, items: [1, 1, 0.5], min: 'rare', luck: 1, health: 0, potion: 0 },
};

/** Fundorte eines Gebiets. Truhen gehören zu jedem; der Boss nur zu seinem eigenen Fall und seiner Truhe. */
export const sourcesOf = (region: RegionId): Source[] => (region === 'hub' ? [] : [region, 'chest', ...(Regions.find(region)?.boss ? [Regions.get(region).boss!] : [])]);
const spotsOf = (w: World, kind: LootRank | 'chest', bossChest = false): Source[] => { const id = w.state.spec.regionId, r = LANDS.get(id)?.base ?? id /* eigene Gebiete geben her, was ihr Vorbild hat */, boss = Regions.find(id)?.boss; if (r === 'hub') return []; if (w.mem.door) return ['doors', r]; return [r, ...(kind === 'chest' ? ['chest' as const] : []), ...(boss && (kind === 'boss' || bossChest) ? [boss] : [])]; };
/** Gegnerlevel des laufenden Gebiets. */
export const areaLevel = (w: World): number => (w.mem.door || w.mem.huntLevel || w.mem.earlyLevel ? ((w.mem.huntLevel ?? w.mem.level) as number) : (w.state.spec.quest?.level ?? Regions.find(w.state.spec.regionId)?.level ?? 1) + DIFFICULTY[w.state.spec.difficulty].level);
export const regionResource = (w: World): ResourceId | null => { const r = w.state.spec.regionId; return r === 'hub' ? null : REGION_RESOURCE[r]; };
/** Gegenstandslevel: folgt dem Gegner, bleibt aber für den Träger nutzbar (Koop mit stärkerem Host). Höchstlevel ohne Deckel. */
export const dropLevel = (enemyLevel: number, playerLevel: number): number => (playerLevel >= 30 ? enemyLevel : Math.min(enemyLevel, playerLevel + 4));

const scatter = (w: World, x: number, z: number, r: number) => { const a = w.rng.range(0, Math.PI * 2), d = w.rng.range(0.4, r); return w.freeSpot(x + Math.sin(a) * d, z + Math.cos(a) * d, 0.25); };
const put = (w: World, p: Actor, x: number, z: number, r: number, o: Partial<Pickup> & Pick<Pickup, 'kind' | 'amount'>) => { const at = scatter(w, x, z, r); w.spawnPickup({ ...o, ownerId: p.id, x: at.x, z: at.z }); };

/** Pechschutz: in Aufträgen kürzer als auf freier Expedition */
function pityOf(w: World): { soft: number; hard: number } { if (!w.state.spec.quest) return pace().pity; const { pity, stretch } = pace().quest, { regionId, quest } = w.state.spec, k = stretch[(quest.chapter === 'doors' ? undefined : quest.chapter) ?? regionId] ?? 1; return { soft: pity.soft * k, hard: pity.hard * k }; }
/** Würfelt einen Gegenstand für einen Spieler (Klasse, Glück, Pechschutz) – ohne ihn abzulegen. */
export function rollItem(w: World, p: Actor, o: { luck?: number; min?: Rarity; level?: number; at?: Source[]; slot?: ItemSlotType; /** gezielt für diesen Helden */ fit?: boolean } = {}) {
  const setup = p.setup!, pity = (w.mem.pity ??= {}) as Record<number, number>, n = (pity[p.id] ??= setup.pity ?? 0), itemLevel = dropLevel(o.level ?? areaLevel(w), p.level);
  const luck = (o.luck ?? 0) + (setup.luck ?? 0) + DIFFICULTY_LUCK[w.state.spec.difficulty] + Math.max(0, n - pityOf(w).soft) / 20;
  const { generateItem, rank } = smith(), it = generateItem(w.rng, { itemLevel, classId: setup.classId, luck, min: n >= pityOf(w).hard && itemLevel >= pace().pity.from ? 'legendary' : o.min, prefer: setup.weapon, elements: usedElements(setup), begun: setup.wants?.pieces, ...(w.state.spec.quest ? { plain: setup.wants?.plain } : {}), ...(o.slot ? { slot: o.slot } : {}), ...(o.fit && setup.wants ? { fit: setup.wants.traits ?? [] } : {}), at: o.at ?? spotsOf(w, 'normal'), ...(w.mem.door ? { door: w.mem.door.id } : {}) });
  pity[p.id] = rank(it.rarity) >= rank('legendary') ? 0 : n + 1; return it;
}
/** Ab diesem Gebietslevel ist der Fund am Ziel eines Auftrags mindestens episch: Sonst fände man ab Kapitel 2 kaum noch Besseres (docs/BEUTE.md) */
const AIM_EPIC = 8, /** und am Ende jeder Etappe des letzten Kapitels ein Einzelstück oder Set-Teil */ AIM_LEGEND = 21;
/** `find` senkt alle Fundchancen: Größere Gruppen erschlagen mehr Gegner, jeder soll je Lauf etwa gleich viel finden. */
function rollTable(w: World, p: Actor, t: Table, x: number, z: number, level: number, at: Source[], find = 1, /** Platz des ersten Fundes */ aim?: ItemSlotType | null) {
  if (!p.setup) return; const rng = w.rng, reward = DIFFICULTY[w.state.spec.difficulty].reward, spread = 0.9 + t.items.length * 0.45, regional = regionResource(w);
  const res = (resource: ResourceId, [a, b]: Range, chance: number, f: number) => { if (rng.chance(chance * find)) put(w, p, x, z, spread, { kind: 'resource', resource, amount: Math.max(1, Math.round(rng.range(a, b) * f)) }); };
  const growth = reward ** 0.6, wealth = 1 + (level - 1) * 0.05, matter = 1 + (level - 1) * 0.03, fine = reward ** 0.4, more = 1 + fv(p, 'find_matter') / 100;
  res('gold', t.gold, t.goldChance, wealth * growth * (1 + (p.setup.goldFind ?? 0) + fv(p, 'find_gold') / 100)); res('essence', t.essence, t.essenceChance, matter * growth * more);
  res('shards', t.shards, t.shardChance, fine); if (regional) res(regional, t.regional, t.regionalChance, fine * more);
  const grit = aim && !w.state.spec.quest ? GRIT[w.state.spec.regionId] : undefined, prize = !!grit && rng.chance(grit.prize + DIFFICULTY_IDS.indexOf(w.state.spec.difficulty) * 0.2);
  for (const [i, chance] of t.items.entries()) if (rng.chance(chance * find * (w.state.spec.quest && (chance < 1 || t === TABLES.elite) ? pace().quest.items : 1))) { const item = rollItem(w, p, { luck: t.luck, min: t.min, level, at, ...(aim ? { fit: true } : {}), ...(aim && !i ? { slot: aim, min: prize || (level >= AIM_LEGEND && w.state.spec.quest?.step === 'story') ? 'legendary' : level >= AIM_EPIC ? 'epic' : t.min } : {}) }); put(w, p, x, z, spread, { kind: 'item', item, amount: 1 }); }
  if (rng.chance(p.hp < p.stats.maxHp * 0.4 ? t.health * 2 * find : t.health * find)) put(w, p, x, z, spread, { kind: 'health', amount: 0.12 });
  if (rng.chance(t.potion * find)) put(w, p, x, z, spread, { kind: 'potion', amount: 1 });
}
/** Wird vom Director bei jedem Gegnertod aufgerufen. Beschworenes (Schattlinge) lässt nur gelegentlich Heilung fallen. */
export function rollDrops(w: World, enemyId: string, x: number, z: number, r: LootRank, level = areaLevel(w)) {
  const at = spotsOf(w, r), party = partyOf(w), find = r === 'normal' ? party.reward : r === 'elite' ? party.eliteReward : 1;
  for (const p of w.players) {
    if (enemyId === 'shadeling' && r === 'normal') { if (w.rng.chance(0.05 * find)) put(w, p, x, z, 0.8, { kind: 'health', amount: 0.08 }); }
    else rollTable(w, p, TABLES[r], x, z, level, at, find);
  }
}
/** Truheninhalt für einen Spieler. Stufe 1 = am Weg, 2 = Abzweig/Ereignis, 3 = Geheimnis oder Ziel eines Auftrags, 4 = Bosstruhe. In Aufträgen und in der Bosstruhe der Etappen nach Kapitel 5 passt der erste Fund einer prächtigen Truhe zum Helden und an seinen schwächsten Platz; am Ende einer Etappe liegt darin auch schon Beute des Bosses. */
export function rollChest(w: World, playerId: number, tier: number, x: number, z: number) {
  const p = w.actor(playerId); if (p?.kind === 'player') rollTable(w, p, TABLES[`chest${Math.min(4, Math.max(1, Math.round(tier) || 1)) as 1 | 2 | 3 | 4}`], x, z, areaLevel(w), spotsOf(w, 'chest', tier >= 4 || (tier === 3 && w.state.spec.quest?.step === 'story')), 1, (tier === 3 && w.state.spec.quest) || (tier >= (w.state.run.climb ? 3 : 4) && GRIT[w.state.spec.regionId]) ? p.setup?.wants?.slot : null);
}
const REACH = 0.9, MAGNET = 3.2, SETTLE = 0.45;
function collect(w: World, a: Actor, p: Pickup) {
  const l = w.lootOf(a.id);
  if (p.kind === 'health') w.heal(null, a, a.stats.maxHp * p.amount); else if (p.kind === 'potion') a.potions += p.amount;
  else if (p.kind === 'item' && p.item) l.items.push(p.item); else if (p.resource) l.resources[p.resource] = (l.resources[p.resource] ?? 0) + p.amount;
  w.emit({ type: 'pickup', playerId: a.id, kind: p.kind, item: p.item, resource: p.resource, amount: p.amount });
}
/** Gleich in die Tasche statt auf den Boden, etwa im Boot: Auf dem Wasser käme niemand mehr daran. */
export function bank(w: World, playerId: number, resource: ResourceId, amount: number) { const a = w.actor(playerId); if (a && amount > 0) collect(w, a, { kind: 'resource', resource, amount } as Pickup); }
/** Wer nach dem Sieg geht, bevor die Reise endet, bekommt trotzdem, was noch für ihn auf dem Boden liegt. */
export function sweep(w: World, id: number) { const a = w.actor(id); if (a) w.state.pickups = w.state.pickups.filter((p) => p.ownerId !== id || (p.kind !== 'item' && p.kind !== 'resource') || (collect(w, a, p), false)); }
/** Aufsammeln im Vorbeigehen. Nach einem Sieg geht Liegengebliebenes automatisch an seinen Besitzer. Was einem Gegangenen gehörte, sieht und nimmt niemand mehr: Es verschwindet. */
export function updatePickups(w: World, dt: number) {
  const list = w.state.pickups; if (!list.length) return; const won = w.state.run.phase === 'victory', players = w.players; let keep = 0;
  for (const p of list) {
    if (p.ownerId && !players.some((a) => a.id === p.ownerId)) continue; p.t += dt; let taken = false;
    if (won && (p.kind === 'item' || p.kind === 'resource')) { const a = players.find((x) => !p.ownerId || x.id === p.ownerId); if (a) { collect(w, a, p); taken = true; } }
    else if (p.t >= SETTLE) for (const a of players) {
      if (!w.isAlive(a) || (p.ownerId && p.ownerId !== a.id) || (p.kind === 'health' && a.hp >= a.stats.maxHp - 0.5)) continue; const d = dist(a.x, a.z, p.x, p.z);
      if (d < MAGNET * (1 + fv(a, 'find_reach') / 100) && d > REACH * 0.8) { const k = Math.min(1, (dt * 9) / d); p.x += (a.x - p.x) * k; p.z += (a.z - p.z) * k; }
      if (d <= REACH) { collect(w, a, p); taken = true; break; }
    }
    if (!taken) list[keep++] = p;
  }
  list.length = keep;
}
