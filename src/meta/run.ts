/** Abrechnung eines Laufs und Freischaltungen von Regionen und Schwierigkeitsgraden. Gilt solo und im Koop gleich. */
import type { BossId, DifficultyId, RegionId, ResourceId } from '../contracts/ids';
import { DIFFICULTY_IDS, EXPEDITION_REGIONS, RESOURCE_IDS } from '../contracts/ids';
import type { CharacterSave, ItemInstance, ProfileSave, RunSummary } from '../contracts/meta';
import type { RunPlayerLoot, RunState } from '../contracts/sim';
import { generateItem, rank } from '../data/items';
import { sanctuaryPerk } from '../data/sanctuary';
import { Abilities, Regions } from '../sim/registry';
import { type Cost, addCost, count, counter, grant, metaRng, newId } from './common';
import { settleGoals } from './goals';
import { restockMarket } from './hub';
import { INVENTORY_CAP, salvageValue } from './inventory';
import { findSpecial } from '../data/specials';
import { gainXp, xpBonus } from './progress';

export const DIFFICULTY_NAME: Record<DifficultyId, string> = { wanderer: 'Wanderer', veteran: 'Veteran', nightmare: 'Albtraum', eclipse: 'Eclipse' };
/** Was besiegt sein muss, damit ein Schwierigkeitsgrad offensteht. */
const DIFFICULTY_GATE: Record<Exclude<DifficultyId, 'wanderer'>, { boss: BossId; on: DifficultyId; text: string }> = {
  veteran: { boss: 'fallen_guardian', on: 'wanderer', text: 'Besiege den Gefallenen Wächter' },
  nightmare: { boss: 'eclipse_heart', on: 'wanderer', text: 'Besiege das Herz der Eclipse' },
  eclipse: { boss: 'eclipse_heart', on: 'nightmare', text: 'Besiege das Herz der Eclipse auf Albtraum' },
};
const level = (d: DifficultyId) => DIFFICULTY_IDS.indexOf(d);
const beaten = (p: ProfileSave, boss: BossId | null | undefined, on: DifficultyId) => !!boss && p.story.bosses[boss] !== undefined && level(p.story.bosses[boss]!) >= level(on);

export const canEnter = (p: ProfileSave, r: RegionId, d: DifficultyId): boolean => p.story.unlockedRegions.includes(r) && p.story.unlockedDifficulties.includes(d);
/** Hinweis für versiegelte Portalziele; null = offen. */
export function entryHint(p: ProfileSave, r: RegionId, d: DifficultyId): string | null {
  if (!p.story.unlockedRegions.includes(r)) { const before = EXPEDITION_REGIONS[EXPEDITION_REGIONS.indexOf(r) - 1]; return before ? `Bezwinge zuerst: ${Regions.get(before).name}` : 'Noch versiegelt'; }
  return p.story.unlockedDifficulties.includes(d) || d === 'wanderer' ? null : DIFFICULTY_GATE[d].text;
}
/** Leitet Freischaltungen aus den besiegten Bossen ab. Regionen öffnen sich der Reihe nach, auch wenn ein Host weiter ist. */
export function updateUnlocks(p: ProfileSave): string[] {
  const out: string[] = [], s = p.story;
  EXPEDITION_REGIONS.forEach((r, i) => { const prev = EXPEDITION_REGIONS[i - 1]; if (!s.unlockedRegions.includes(r) && (!prev || (s.unlockedRegions.includes(prev) && beaten(p, Regions.get(prev).boss, 'wanderer')))) { s.unlockedRegions.push(r); out.push(`Neue Region: ${Regions.get(r).name}`); } });
  s.unlockedRegions.sort((a, b) => EXPEDITION_REGIONS.indexOf(a) - EXPEDITION_REGIONS.indexOf(b));
  for (const d of DIFFICULTY_IDS) if (d !== 'wanderer' && !s.unlockedDifficulties.includes(d) && beaten(p, DIFFICULTY_GATE[d].boss, DIFFICULTY_GATE[d].on)) { s.unlockedDifficulties.push(d); out.push(`Neue Schwierigkeit: ${DIFFICULTY_NAME[d]}`); }
  return out;
}

/** Geräumte Räume, ab denen eine Niederlage als „kurz vor dem Ziel“ gilt */
const FULL_PROGRESS_ROOMS = 9;
/** Anteil, der nach einer Niederlage erhalten bleibt: 35 % + Fortschritt + Ausbau, höchstens 90 %. */
export function keepShare(p: ProfileSave, run: Pick<RunState, 'cleared'>): number {
  return Math.min(0.9, 0.35 + 0.3 * Math.min(1, run.cleared.length / FULL_PROGRESS_ROOMS) + p.hub.buildings.portal * 0.07 + sanctuaryPerk(p.hub.sanctuary, 'keep'));
}
const VICTORY_BONUS = 0.15, VICTORY_XP = 0.1;
const byValue = (a: ItemInstance, b: ItemInstance) => rank(b.rarity) - rank(a.rarity) || b.itemLevel - a.itemLevel;

/** Verrechnet einen beendeten Lauf mit dem Spielstand und liefert die Abrechnung für den Ergebnisbildschirm. `loot` bleibt unverändert. */
export function applyRunResult(p: ProfileSave, c: CharacterSave, run: RunState, loot: RunPlayerLoot, victory: boolean): RunSummary {
  const share = victory ? 1 : keepShare(p, run), kept: Cost = {}, lost: Cost = {}, unlocked: string[] = [], failedKey = `failed_${run.regionId}`;
  for (const r of RESOURCE_IDS) {
    const v = Math.max(0, Math.round(loot.resources[r] ?? 0)); if (!v) continue;
    const keep = victory ? Math.round(v * (1 + VICTORY_BONUS + p.hub.buildings.portal * 0.05)) : Math.ceil(v * share); kept[r] = keep; if (keep < v) lost[r] = v - keep;
  }
  // Gegenstände: Die seltensten werden zuerst gerettet, mindestens einer.
  const found = [...loot.items].sort(byValue), n = victory ? found.length : Math.min(found.length, Math.max(found.length ? 1 : 0, Math.ceil(found.length * share)));
  const itemsKept = found.slice(0, n).map((i) => ({ ...structuredClone(i), isNew: true })), itemsLost = found.length - n;

  // Bosse, erster Sieg, Freischaltungen
  if (victory) {
    const boss = Regions.find(run.regionId)?.boss;
    if (boss) {
      const before = p.story.bosses[boss], first = before === undefined || level(before) < level(run.difficulty);
      if (first) {
        p.story.bosses[boss] = run.difficulty; const d = level(run.difficulty), bonus: Cost = { shards: 4 + d * 6, essence: 30 + d * 40 };
        for (const k in bonus) kept[k as ResourceId] = (kept[k as ResourceId] ?? 0) + bonus[k as ResourceId]!;
        itemsKept.push(generateItem(metaRng(), { itemLevel: Math.max(c.level, Regions.get(run.regionId).level) + 1, classId: c.classId, rarity: d >= 1 ? 'legendary' : 'epic', prefer: c.equipment.weapon?.weapon }));
        unlocked.push(`Erster Sieg auf ${DIFFICULTY_NAME[run.difficulty]}: besondere Beute`);
      }
    }
    unlocked.push(...updateUnlocks(p));
  }
  grant(p, kept);

  // Gepäck: Kennungen eindeutig halten, Überzähliges (Geringstes zuerst) zerlegen
  const uids = new Set([...c.inventory, ...Object.values(c.equipment)].map((i) => i?.uid));
  for (const it of itemsKept) { if (uids.has(it.uid)) it.uid = newId(); uids.add(it.uid); }
  itemsKept.sort(byValue); const room = Math.max(0, INVENTORY_CAP - c.inventory.length), overflow = itemsKept.slice(room);
  c.inventory.push(...itemsKept.slice(0, room)); if (overflow.length) { const gain = overflow.reduce<Cost>((s, i) => addCost(s, salvageValue(i)), {}); grant(p, gain); unlocked.push(`Gepäck voll: ${overflow.length} Funde zerlegt`); }

  // Zähler und Pechschutz
  const legendary = itemsKept.filter((i) => rank(i.rarity) >= rank('legendary')).length, mythic = itemsKept.filter((i) => i.rarity === 'mythic').length;
  if (legendary) count(p, 'legendary', legendary); if (mythic) count(p, 'mythic', mythic); if (run.secrets) count(p, 'secrets', run.secrets);
  const lastLegend = loot.items.map((i) => rank(i.rarity) >= rank('legendary')).lastIndexOf(true);
  c.pity = lastLegend >= 0 ? loot.items.length - 1 - lastLegend : (c.pity ?? 0) + loot.items.length;
  c.stats.runs++; c.stats.kills += loot.kills;
  if (victory) {
    c.stats.victories++; c.stats.bosses++; if (run.time < 600) count(p, 'swift'); if (!loot.downs && level(run.difficulty) >= 1) count(p, 'unscathed'); if (counter(p, failedKey)) { count(p, 'return'); delete p.story.flags[`n_${failedKey}`]; }
  } else { c.stats.deaths++; count(p, failedKey); }

  const xpGained = Math.round(loot.xp * (1 + xpBonus(p) + (victory ? VICTORY_XP : 0))), xp = gainXp(p, c, xpGained);
  if (xp.levels) unlocked.unshift(`Level ${c.level} erreicht`); for (const id of xp.learnable) unlocked.push(`Im Archiv erlernbar: ${findSpecial(id)?.name ?? Abilities.find(id)?.name ?? id}`);
  if (xp.afterglow) unlocked.push(xp.afterglow > 1 ? `Nachglut: ${xp.afterglow} Belohnungen` : 'Nachglut: Belohnung erhalten');
  restockMarket(p, c);
  const goals = settleGoals(p, c); for (const g of goals) unlocked.push(`Ziel erreicht: ${g.name}`);
  return { victory, regionId: run.regionId, difficulty: run.difficulty, time: run.time, kills: loot.kills, damage: loot.damage, secrets: run.secrets, xpGained, levelsGained: xp.levels, kept, lost, itemsKept, itemsLost, unlocked, autoSalvaged: overflow.length, goals: goals.map((g) => g.id) };
}
