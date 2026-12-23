/**
 * Simulierter Spielverlauf: echte Beutewürfe und echte Spielstand-Aktionen, nur der Kampf ist ein Modell.
 * Laufumfang gemessen am Weltpaket (Ø 74 Gegner, 6 Eliten, 6–7 Truhen, 1320 Erfahrung auf Gebietslevel 1).
 */
import './meta.helpers';
import { runState } from './meta.helpers';
import { setupFor, spec } from './helpers';
import type { ClassId, DifficultyId, EquipSlot, RegionId } from '../src/contracts/ids';
import { BOSS_IDS, BUILDING_IDS, DIFFICULTY_IDS, EXPEDITION_REGIONS, RARITIES } from '../src/contracts/ids';
import type { CharacterSave, ItemInstance, MetaAction, ProfileSave, RunSummary } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { World } from '../src/sim/World';
import { rollChest, rollDrops } from '../src/sim/loot';
import { Classes, Regions } from '../src/sim/registry';
import * as A from '../src/meta/actions';
import { seedIds, seedMeta } from '../src/meta/common';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup, finalStats } from '../src/meta/setup';
import { rating } from '../src/meta/stats';

export const DIFF: Record<DifficultyId, { level: number; hp: number; dmg: number; reward: number }> = { wanderer: { level: 0, hp: 1, dmg: 1, reward: 1 }, veteran: { level: 6, hp: 1.5, dmg: 1.35, reward: 1.5 }, nightmare: { level: 14, hp: 2.3, dmg: 1.8, reward: 2.2 }, eclipse: { level: 24, hp: 3.4, dmg: 2.4, reward: 3.2 } };
/** Stärke des Charakters im Verhältnis zum Gebiet; 1 = wie Level 1 in den Wäldern. */
export function edge(p: ProfileSave, c: CharacterSave, r: RegionId, d: DifficultyId) {
  const level = Regions.get(r).level + DIFF[d].level, k = 1 + (level - 1) * 0.12, fresh = newCharacter('x', c.classId), a = rating(finalStats(buildSetup(p, c)), level, c.classId), b = rating(finalStats(buildSetup(newProfile(), fresh)), 1, c.classId);
  return { damage: a.damage / b.damage / (k * DIFF[d].hp), toughness: a.toughness / b.toughness / (k * DIFF[d].dmg) };
}
export interface RunLog { n: number; region: RegionId; difficulty: DifficultyId; win: boolean; level: number; damage: number; toughness: number; summary: RunSummary; best: string; buildings: number; gold: number; essence: number; shards: number; upgrades: number; sanctuary: number }

/** Verwaltung zwischen den Läufen, wie sie ein vernünftiger Spieler vornimmt. */
export function manage(p: ProfileSave, c: CharacterSave) {
  const act = (a: MetaAction) => a(p, c).ok, lead = Classes.get(c.classId).primary;
  while (c.attributePoints >= 3) { act(A.spendAttribute(lead, 2)); act(A.spendAttribute('vitality', 1)); }
  const level = (it: ItemInstance, to: EquipSlot | null) => ({ ...it, upgrade: Math.max(it.upgrade, Math.min(c.equipment[to!]?.upgrade ?? 0, A.maxUpgrade(p)) - 1) }); // Erstattung deckt den größten Teil
  const value = (d: A.ItemCompare | null) => (d ? d.damage + d.toughness * 0.7 + (d.effectChange ? 3 : 0) : -1);
  for (let again = true, i = 0; again && i < 15; i++) { again = false; const pick = c.inventory.map((it) => ({ it, v: value(A.compareItem(p, c, level(it, A.targetSlot(c, it)))) })).sort((a, b) => b.v - a.v)[0]; if (pick && pick.v > 0.8) again = act(A.equip(pick.it.uid)); }
  A.marketOffers(p, c).forEach((o, i) => { if (!o.sold && value(A.compareItem(p, c, o.item)) > 6 && p.resources.gold > o.price * 1.5 && act(A.buyMarketItem(i))) act(A.equip(c.inventory.at(-1)!.uid)); });
  act(A.salvage(c.inventory.map((i) => i.uid)));
  for (const l of A.learnables(c)) if (l.kind !== 'special' || l.level <= c.level) act(A.unlockAbility(l.id));
  for (const b of [...BUILDING_IDS].sort((x, y) => p.hub.buildings[x] - p.hub.buildings[y])) act(A.upgradeBuilding(b));
  const saving = BUILDING_IDS.some((b) => p.hub.buildings[b] < 2) ? 0.5 : 0.8;
  for (const s of A.sanctuaryList(p)) if (s.cost && !s.blocked && !s.def.group && (s.cost.essence ?? 0) < p.resources.essence * saving) act(A.buySanctuary(s.def.id));
  for (let k = 0; k < 6; k++) for (const it of Object.values(c.equipment)) { const cost = it && A.itemUpgradeCost(p, it); if (cost && it.itemLevel >= c.level - 4 && (cost.gold ?? 0) < p.resources.gold * 0.25 && (cost.essence ?? 0) < p.resources.essence * 0.4) act(A.upgradeItem(it.uid)); }
}

/** Welten werden je Region wiederverwendet: Die Kartenerzeugung spielt hier keine Rolle und kostet am meisten Zeit. */
const worlds = new Map<RegionId, World>();
export function fresh(region: RegionId, difficulty: DifficultyId, seed: number): World {
  let w = worlds.get(region); if (!w) worlds.set(region, (w = new World(spec(region)))); for (const p of w.players) w.removeActor(p.id);
  w.state.spec = { ...w.state.spec, difficulty }; w.state.pickups = []; w.state.run.loot = {}; w.mem.pity = {}; w.rng = new Rng(seed); w.drain(); return w;
}
/** Spielt `runs` Läufe. `skill` 1 = durchschnittlich: Ein Sieg gelingt bei ausgeglichener Stärke in etwa 70 % der Fälle. */
export function career(o: { cls: ClassId; seed: number; runs: number; skill?: number; /** erst die Geschichte beenden, dann schwerere Grade */ story?: boolean; until?: (c: CharacterSave) => boolean }): { p: ProfileSave; c: CharacterSave; log: RunLog[] } {
  seedMeta(o.seed); seedIds(o.seed); const rng = new Rng(o.seed * 7 + 1), p = newProfile(), c = newCharacter('Sim', o.cls), log: RunLog[] = []; p.characters.push(c); p.activeCharacter = c.id;
  const chance = (r: RegionId, d: DifficultyId) => { const e = edge(p, c, r, d), x = Math.min(e.damage, 3) ** 0.5 * Math.min(e.toughness, 3) ** 0.5 * (o.skill ?? 1); return Math.min(0.97, Math.max(0.02, 0.7 + (x - 1) * 0.9)); };
  for (let n = 1; n <= o.runs && !o.until?.(c); n++) {
    manage(p, c);
    // Zielwahl: das höchste offene Gebiet mit vertretbarer Aussicht, sonst das aussichtsreichste
    const open = DIFFICULTY_IDS.flatMap((d) => EXPEDITION_REGIONS.filter((r) => A.canEnter(p, r, d)).map((r) => ({ r, d, w: chance(r, d), fresh: !p.story.bosses[Regions.get(r).boss!] || DIFFICULTY_IDS.indexOf(p.story.bosses[Regions.get(r).boss!]!) < DIFFICULTY_IDS.indexOf(d) })));
    const good = open.filter((x) => x.w >= 0.5 && (!o.story || x.d === 'wanderer' || p.story.bosses.eclipse_heart)).sort((a, b) => Number(b.fresh) - Number(a.fresh) || Regions.get(b.r).level + DIFF[b.d].level - Regions.get(a.r).level - DIFF[a.d].level), go = good[0] ?? open.sort((a, b) => b.w - a.w)[0]!;
    const e = edge(p, c, go.r, go.d), win = rng.chance(go.w), part = win ? 1 : rng.range(0.35, 1), w = fresh(go.r, go.d, rng.int(1, 1e9)), a = w.addPlayer({ ...setupFor(o.cls), ...buildSetup(p, c) }), level = Regions.get(go.r).level + DIFF[go.d].level;
    const times = (k: number, f: () => void) => { for (let i = 0; i < Math.round(k * part); i++) f(); };
    times(68, () => rollDrops(w, 'lost', a.x, a.z, 'normal')); times(6, () => rollDrops(w, 'lost', a.x, a.z, 'elite')); times(4, () => rollChest(w, a.id, 1, a.x, a.z)); times(2, () => rollChest(w, a.id, 2, a.x, a.z)); if (win) { rollDrops(w, 'hollow_stag', a.x, a.z, 'boss'); rollChest(w, a.id, 4, a.x, a.z); }
    const loot = w.lootOf(a.id); for (const k of w.state.pickups) if (k.item) loot.items.push(k.item); else if (k.resource) loot.resources[k.resource] = (loot.resources[k.resource] ?? 0) + k.amount;
    loot.xp = Math.round((win ? 1320 : 920 * part) * (1 + (level - 1) * 0.14) * DIFF[go.d].reward); loot.kills = Math.round(74 * part);
    const from = c.level, summary = A.applyRunResult(p, c, runState({ region: go.r, difficulty: go.d, cleared: Math.round(9 * part), time: 780 }), loot, win), eq = Object.values(c.equipment);
    log.push({ n, region: go.r, difficulty: go.d, win, level: from, ...e, summary, best: RARITIES.map((r) => eq.filter((i) => i?.rarity === r).length).join('/'), buildings: Object.values(p.hub.buildings).reduce((x, y) => x + y, 0), gold: p.resources.gold, essence: p.resources.essence, shards: p.resources.shards, upgrades: eq.reduce((s, i) => s + (i?.upgrade ?? 0), 0), sanctuary: Object.values(p.hub.sanctuary).reduce((x, y) => x + y, 0) });
  }
  manage(p, c); return { p, c, log };
}
export const table = (log: RunLog[]): string => ['Lauf Gebiet     Grad      Erg Lvl  Schaden Zähigk. | getragen g/u/s/e/l/m  +Summe | Gold  Essenz Splitter Bau Heil', ...log.map((l) => `${String(l.n).padStart(3)}  ${l.region.padEnd(10)} ${l.difficulty.padEnd(9)} ${l.win ? 'Sieg' : ' –  '} ${String(l.level).padStart(2)}   ${l.damage.toFixed(2)}   ${l.toughness.toFixed(2)}   | ${l.best.padEnd(20)} ${String(l.upgrades).padStart(3)}  | ${String(l.gold).padStart(6)} ${String(l.essence).padStart(5)} ${String(l.shards).padStart(4)}  ${String(l.buildings).padStart(2)}  ${l.sanctuary}`)].join('\n');
export const beaten = (p: ProfileSave) => BOSS_IDS.filter((b) => p.story.bosses[b]).length;
