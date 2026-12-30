/** Abrechnung eines Laufs und Freischaltungen von Regionen und Schwierigkeitsgraden. Gilt solo und im Koop gleich. */
import { clearMeal } from './harbor';
import type { BossId, MiniBossId, DifficultyId, RegionId, ResourceId } from '../contracts/ids';
import { DIFFICULTY_IDS, EXPEDITION_REGIONS, RESOURCE_IDS, SMITH_IDS, STORY_REGIONS } from '../contracts/ids';
import type { CharacterSave, ItemInstance, ProfileSave, RunSummary } from '../contracts/meta';
import type { RunPlayerLoot, RunState } from '../contracts/sim';
import { generateItem, rank } from '../data/items';
import { REGION_GATE } from '../data/regions';
import { LANDS } from '../data/lands';
import { SPECIALS } from '../data/specials';
import { CHAPTERS, isLast } from '../data/chapters';
import { pace, xpForLevel } from '../data/pace';
import { GRIT, STAGE_FIRST_XP } from '../data/stages';
import { earlyFlag } from '../data/stages';
import type { Source } from '../data/items/sources';
import { sanctuaryPerk } from '../data/sanctuary';
import { dropLevel } from '../sim/loot';
import { DIFFICULTY } from '../sim/world/director';
import { Regions } from '../sim/registry';
import { huntOnly } from '../sim/world/quiet';
import { COUNTER, type Cost, addCost, count, counter, grant, housemates, metaRng, newId } from './common';
import { syncDoors, bookQuest, keepNear, chapterView, chapterFor } from './chapters';
import { bookClimb } from './climb';
import { settleGoals } from './goals';
import { restockMarket } from './hub';
import { BAG_LIMIT, salvageValue } from './inventory';
import { gainXp, learnables, xpBonus } from './progress';
import { elementsOf, wantsOf } from './setup';

export const DIFFICULTY_NAME: Record<DifficultyId, string> = { wanderer: 'Wanderer', veteran: 'Veteran', nightmare: 'Albtraum', eclipse: 'Eclipse' };
/** Was besiegt sein muss, damit ein Schwierigkeitsgrad offensteht. */
const DIFFICULTY_GATE: Record<Exclude<DifficultyId, 'wanderer'>, { boss: BossId; on: DifficultyId; text: string }> = {
  veteran: { boss: 'fallen_guardian', on: 'wanderer', text: 'Besiege den Gefallenen Wächter' },
  nightmare: { boss: 'eclipse_heart', on: 'wanderer', text: 'Besiege das Herz der Eclipse' },
  eclipse: { boss: 'eclipse_heart', on: 'nightmare', text: 'Besiege das Herz der Eclipse auf Albtraum' },
};
/** Höchstes Level einer Welt: Gebiete gehören allen, die in ihr leben. */
export const topLevel = (crew: readonly { level: number }[]) => Math.max(1, ...crew.map((c) => c.level));
export const topHere = (p: ProfileSave) => topLevel(housemates(p, p));
/** Gebiet, dessen Boss davor schon besiegt ist, dem aber noch Level fehlen. */
export const waitingRegion = (p: Pick<ProfileSave, 'story'>, top: number): { id: RegionId; from: number } | null => { const i = EXPEDITION_REGIONS.findIndex((r) => !p.story.unlockedRegions.includes(r)), id = EXPEDITION_REGIONS[i], from = id && pace().regionFrom[id]; return id && from && beaten(p, Regions.get(EXPEDITION_REGIONS[i - 1]!).boss, 'wanderer') && top < from ? { id, from } : null; };
/** dasselbe für die offene Welt */
export const waitingHere = (p: ProfileSave) => waitingRegion(p, topHere(p));
const level = (d: DifficultyId) => DIFFICULTY_IDS.indexOf(d);
const previous = (d: DifficultyId): DifficultyId => DIFFICULTY_IDS[Math.max(0, level(d) - 1)]!;
const beaten = (p: Pick<ProfileSave, 'story'>, boss: BossId | null | undefined, on: DifficultyId) => !!boss && p.story.bosses[boss] !== undefined && level(p.story.bosses[boss]!) >= level(on);

export const canEnter = (p: ProfileSave, r: RegionId, d: DifficultyId): boolean => p.story.unlockedRegions.includes(r) && p.story.unlockedDifficulties.includes(d);
/** Ist erfüllt, was ein Nebengebiet öffnet? */
const gateMet = (p: Pick<ProfileSave, 'story'>, r: RegionId, top: number): boolean => { const g = REGION_GATE[r]; return !!g && (typeof g === 'string' ? beaten(p, g, 'wanderer') : g.flags.every((f) => !!p.story.flags[f]) && top >= (g.level ?? 1)); };
/** Hinweis für versiegelte Portalziele; null = offen. */
export function entryHint(p: ProfileSave, r: RegionId, d: DifficultyId): string | null {
  if (!p.story.unlockedRegions.includes(r)) { const gate = REGION_GATE[r]; if (gate && typeof gate !== 'string') return gate.text || 'Noch versiegelt'; const before = gate ? Regions.all().find((x) => x.boss === gate)?.id : STORY_REGIONS[STORY_REGIONS.indexOf(r) - 1]; return !before ? 'Noch versiegelt' : waitingHere(p)?.id === r ? `Öffnet sich ab Level ${pace().regionFrom[r]}` : `Besiege zuerst den Boss: ${Regions.get(before).name}`; }
  if (p.story.unlockedDifficulties.includes(d) || d === 'wanderer') return null;
  const next = (DIFFICULTY_IDS.find((x) => !p.story.unlockedDifficulties.includes(x)) ?? d) as keyof typeof DIFFICULTY_GATE, gate = DIFFICULTY_GATE[next]; return beaten(p, gate.boss, gate.on) && topHere(p) < (pace().difficultyFrom[next] ?? 1) ? `Öffnet sich ab Level ${pace().difficultyFrom[next]}` : gate.text; // zuerst den nächsten offenen Schritt nennen
}
/** Leitet Freischaltungen aus den besiegten Bossen und dem höchsten Level ab. Regionen und Grade öffnen sich der Reihe nach, auch wenn ein Host weiter ist. */
export function updateUnlocks(p: Pick<ProfileSave, 'story'>, top: number): string[] {
  const out: string[] = [], s = p.story;
  STORY_REGIONS.forEach((r, i) => { const prev = STORY_REGIONS[i - 1]; if (!s.unlockedRegions.includes(r) && (!prev || (s.unlockedRegions.includes(prev) && beaten(p, Regions.get(prev).boss, 'wanderer') && top >= (pace().regionFrom[r] ?? 1)))) { s.unlockedRegions.push(r); out.push(`Neues Gebiet: ${Regions.get(r).name}`); } });
  for (const r of EXPEDITION_REGIONS) if (!s.unlockedRegions.includes(r) && gateMet(p, r, top)) { s.unlockedRegions.push(r); out.push(`Neues Gebiet: ${Regions.get(r).name}`); }
  s.unlockedRegions.sort((a, b) => EXPEDITION_REGIONS.indexOf(a) - EXPEDITION_REGIONS.indexOf(b));
  for (const d of DIFFICULTY_IDS) if (d !== 'wanderer' && !s.unlockedDifficulties.includes(d) && s.unlockedDifficulties.includes(previous(d)) && beaten(p, DIFFICULTY_GATE[d].boss, DIFFICULTY_GATE[d].on) && top >= (pace().difficultyFrom[d] ?? 1)) { s.unlockedDifficulties.push(d); out.push(`Neue Schwierigkeit: ${DIFFICULTY_NAME[d]}`); }
  return out;
}

/** Geräumte Räume, ab denen eine Niederlage als „kurz vor dem Ziel“ gilt */
const FULL_PROGRESS_ROOMS = 9;
/** Anteil der Vorräte, der nach einer Niederlage bleibt: 35 % + Fortschritt + Ausbau, höchstens 90 %. Gegenstände bleiben immer alle: Sonst lohnte es sich, vor jedem Boss jeden Fund einmal kurz anzulegen. */
export function keepShare(p: ProfileSave, run: Pick<RunState, 'cleared' | 'climb'>): number {
  const rooms = Math.max(run.cleared.length, run.climb?.height ?? 0); // auf der Kette kommen dieselben Räume wieder
  return Math.min(0.9, 0.35 + 0.3 * Math.min(1, rooms / FULL_PROGRESS_ROOMS) + p.hub.buildings.portal * 0.07 + sanctuaryPerk(p.hub.sanctuary, 'keep'));
}
const VICTORY_BONUS = 0.15, VICTORY_XP = 0.1;
const byValue = (a: ItemInstance, b: ItemInstance) => rank(b.rarity) - rank(a.rarity) || b.itemLevel - a.itemLevel;

/** Ist der Boss des Gebiets in diesem Lauf gefallen? Ohne `bossDown` verrät es das Geschichts-Flag, solange noch kein Sieg verbucht ist. */
function bossFell(p: ProfileSave, run: RunState, victory: boolean): { boss: Exclude<BossId, MiniBossId>; on: DifficultyId } | null {
  if (LANDS.has(run.regionId)) return null; // Eigene Gebiete merken sich ihren Sieg selbst; der Boss des Spiels, der dort vielleicht steht, bleibt im Spiel zu besiegen
  const boss = Regions.find(run.regionId)?.boss; if (!boss) return null;
  if ((victory && !run.quest && !huntOnly(run)) || run.bossDown) return { boss, on: run.difficulty };
  return p.story.bosses[boss] === undefined && p.story.flags[`boss_${boss}`] ? { boss, on: 'wanderer' } : null; // das Flag nennt keinen Grad
}
/** Erfahrung für eine zum ersten Mal geschaffte Etappe */
const stageXp = (c: CharacterSave) => Math.round(xpForLevel(c.level) * STAGE_FIRST_XP);
/**
 * Reist zum Boss nur mit: Im Bosskampf eines Kapitels steht das eigene noch nicht so weit, oder die freie Expedition stünde einem selbst noch nicht offen.
 * Der Sieg gehört dann den anderen, sonst wäre das eigene Kapitel mit einem Lauf vorbei.
 */
export function visiting(p: ProfileSave, run: Pick<RunState, 'regionId' | 'difficulty'> & { quest?: object | null }): boolean {
  const v = chapterView(p, run.regionId); if (!v || v.done) return false; return run.quest ? v.stage < v.stages.length : !canEnter(p, run.regionId, run.difficulty);
}
/** Stehen im eigenen Türen-Kapitel vor der letzten Tür noch andere aus? */
const early = (p: ProfileSave): boolean => { const v = chapterView(p, 'doors'); return !!v && v.stage < v.stages.length; };
/** Wer auf der Kette nur mitreist, hat Frauke und Arnulf noch vor sich: Ihr Sieg zählt erst mit dem eigenen Schritt. Allein auf höherem Grad gilt er wie überall. */
function ownSmiths(p: ProfileSave, run: RunState) {
  const v = chapterView(p, 'skychain'), s = p.story.chapters?.skychain?.stage ?? 0; if (!v || counter(p, 'chain_first') || (!run.quest && run.difficulty !== 'wanderer' && canEnter(p, 'skychain', run.difficulty))) return;
  if (s < v.stages.length) delete p.story.flags.boss_chain_father; if (s < 1 || (s === 1 && run.quest?.id !== 'chain_frauke')) delete p.story.flags.boss_chain_daughter;
}
/** Verbucht einen Bosssieg. Der erste je Schwierigkeitsgrad bringt besondere Beute im Rahmen dessen, was dort auch sonst fällt. */
function creditBoss(p: ProfileSave, c: CharacterSave, run: RunState, boss: Exclude<BossId, MiniBossId>, on: DifficultyId): { bonus: Cost; item: ItemInstance; /** Erfahrung für die geschaffte Etappe */ xp: number } | null {
  const before = p.story.bosses[boss], d = level(on), stage = !!GRIT[run.regionId] && before === undefined; if (before !== undefined && level(before) >= d) return null;
  p.story.bosses[boss] = on; const area = Regions.get(run.regionId).level + DIFFICULTY[on].level;
  const item = generateItem(metaRng(), { itemLevel: Math.max(c.level, dropLevel(area, c.level)) + 1, classId: c.classId, rarity: stage || d >= pace().bossLegend || (run.quest?.step === 'boss' && pace().quest.bossLegend) ? 'legendary' : 'epic', prefer: c.equipment.weapon?.weapon, elements: elementsOf(c), at: [run.regionId as Source, boss], ...(stage ? { own: true } : {}), ...(pace().chapters ? { begun: wantsOf(c).pieces, ...(run.quest || stage ? { fit: wantsOf(c).traits, plain: wantsOf(c).plain } : {}) } : {}) });
  return { bonus: { shards: 4 + d * 6, essence: 30 + d * 40 }, item, xp: stage ? stageXp(c) : 0 };
}
/** Packt Funde ein, auch über die Grenze des Gepäcks hinaus. Erst ab BAG_LIMIT wird Gewöhnliches und Ungewöhnliches zerlegt, das Geringste zuerst. */
function stow(p: ProfileSave, c: CharacterSave, items: ItemInstance[]): { scrap: ItemInstance[]; gain: Cost } {
  const uids = new Set([...c.inventory, ...Object.values(c.equipment)].map((i) => i?.uid)), scrap: ItemInstance[] = [];
  for (const it of items) {
    if (uids.has(it.uid)) it.uid = newId(); uids.add(it.uid);
    if (c.inventory.length < BAG_LIMIT || rank(it.rarity) >= rank('rare')) c.inventory.push(it); else scrap.push(it);
  }
  const gain = scrap.reduce<Cost>((s, i) => addCost(s, salvageValue(i)), {}); if (scrap.length) grant(p, gain); return { scrap, gain };
}

export interface RunOutcome { /** Verbindung zum Host verloren: alles Gefundene bleibt, ohne Siegbonus und ohne Niederlage */ disconnected?: boolean }
/** Verrechnet einen beendeten Lauf mit dem Spielstand und liefert die Abrechnung für den Ergebnisbildschirm. `loot` bleibt unverändert. */
export function applyRunResult(p: ProfileSave, c: CharacterSave, run: RunState, loot: RunPlayerLoot, victory: boolean, outcome: RunOutcome = {}): RunSummary {
  const lostHost = !victory && !!outcome.disconnected, share = victory || lostHost ? 1 : keepShare(p, run), kept: Cost = {}, lost: Cost = {}, unlocked: string[] = [], failedKey = `failed_${run.regionId}`;
  for (const r of RESOURCE_IDS) {
    const v = Math.max(0, Math.round(loot.resources[r] ?? 0)); if (!v) continue;
    const keep = victory ? Math.round(v * (1 + VICTORY_BONUS + p.hub.buildings.portal * 0.05)) : Math.ceil(v * share); kept[r] = keep; if (keep < v) lost[r] = v - keep;
  }
  // Gegenstände gehen nie verloren: Angelegtes gehört schon dem Charakter, alles übrige kommt ins Gepäck, wie die Reise auch endet.
  const claimed = new Set(loot.claimed), worn = loot.items.filter((i) => claimed.has(i.uid)), rescued = loot.items.filter((i) => !claimed.has(i.uid)).map((i) => ({ ...structuredClone(i), isNew: true }));

  let extra = 0;
  const fell = bossFell(p, run, victory), home = chapterFor(run);
  // Wer nur mitreist, hat das Jägerhaus noch vor sich, wie bei den Bossen: Jorid wartet, bis die sieben anderen Türen offen sind
  if (home === 'doors' && run.doors?.includes('lodge') && early(p)) delete p.story.flags.door_lodge;
  /* Die Merker der Schmiede stehen schon im Stand, bevor der Lauf abgerechnet ist: Dort sagt es der Zähler */ const closed = home === 'skychain' && pace().chapters && run.quest ? !!counter(p, 'chain_first') : chapterView(p, home)?.done ?? true;
  if (fell && visiting(p, run)) { c.stats.bosses++; delete p.story.flags[`boss_${fell.boss}`]; } // Lohn und Zähler ja, der eigene Sieg samt besonderer Beute steht noch aus
  else if (fell) {
    const first = creditBoss(p, c, run, fell.boss, fell.on); c.stats.bosses++;
    if (first) { Object.assign(kept, addCost(kept, first.bonus)); rescued.push(first.item); extra = first.xp; unlocked.push(`Erster Sieg auf ${DIFFICULTY_NAME[fell.on]}: besondere Beute`); }
    if (!pace().chapters) unlocked.push(...updateUnlocks(p, topHere(p))); // im neuen Tempo erst nach der Erfahrung, sie zählt dort mit
  }
  if (run.regionId === 'skychain') ownSmiths(p, run);
  const climb = bookClimb(p, run, victory); if (climb) { Object.assign(kept, addCost(kept, climb.gift)); if (climb.climb.record) unlocked.push(`Neue Bestmarke: ${climb.climb.height} ${climb.climb.height === 1 ? 'Glied' : 'Glieder'}`); if (climb.climb.gift) unlocked.push('Kette des Tages: Tageslohn erhalten'); }
  // Die Kette hat keinen Gebietsboss: Als geschafft gilt sie mit dem ersten Sieg über beide Schmiede
  if (run.regionId === 'skychain' && !counter(p, 'chain_first') && SMITH_IDS.every((s) => p.story.flags[`boss_${s}`])) {
    count(p, 'chain_first'); extra = stageXp(c); unlocked.push('Beide Schmiede besiegt: besondere Beute');
    rescued.push(generateItem(metaRng(), { itemLevel: Math.max(c.level, dropLevel(Regions.get(run.regionId).level, c.level)) + 1, classId: c.classId, rarity: 'legendary', prefer: c.equipment.weapon?.weapon, elements: elementsOf(c), at: [run.regionId as Source], fit: wantsOf(c).traits, plain: wantsOf(c).plain }));
  }
  // Das Kapitel der Türen hat keinen Gebietsboss: Wer Jorid befreit, bekommt denselben besonderen Fund wie dort
  if (home === 'doors' && run.quest?.complete && isLast(run.quest.id) && !early(p) && !counter(p, 'doors_done')) {
    count(p, 'doors_done'); extra = stageXp(c); unlocked.push('Alle acht Türen geöffnet: besondere Beute');
    rescued.push(generateItem(metaRng(), { itemLevel: Math.max(c.level, dropLevel(run.quest.level, c.level)) + 1, classId: c.classId, rarity: 'legendary', prefer: c.equipment.weapon?.weapon, elements: elementsOf(c), at: [run.regionId as Source], fit: wantsOf(c).traits, plain: wantsOf(c).plain }));
  }
  grant(p, kept);
  const own = [...worn, ...rescued], legendary = own.filter((i) => rank(i.rarity) >= rank('legendary')).length, mythic = own.filter((i) => i.rarity === 'mythic').length;
  const { scrap, gain } = stow(p, c, rescued.sort(byValue)), itemsKept = rescued.filter((i) => !scrap.includes(i)); if (scrap.length) unlocked.push(`Gepäck voll: ${scrap.length === 1 ? '1 Fund' : `${scrap.length} Funde`} zerlegt`);

  // Zähler und Pechschutz
  if (legendary) count(p, 'legendary', legendary); if (mythic) count(p, 'mythic', mythic); if (run.secrets) count(p, 'secrets', run.secrets); if (run.fires) count(p, 'fires', run.fires); if (run.bells) count(p, 'bells', run.bells); if (run.doorsClean) count(p, 'doors_clean', run.doorsClean); if (run.tricked) count(p, 'tricked', run.tricked); if (run.tracks) count(p, 'tracks', run.tracks); if (run.cranks) count(p, 'cranks', run.cranks); if (run.sea?.lit.length && !run.quest /* im Kapitel brennen sie schon beim Aufbruch */) count(p, 'signals', run.sea.lit.length); if (run.sea?.salvage) count(p, 'salvage', run.sea.salvage); if (run.rested) count(p, 'rested', run.rested); if (run.opened) count(p, 'opened', run.opened); if (run.bright && run.regionId === 'morningland') count(p, 'bright'); if (run.early?.complete) { count(p, 'early'); p.story.flags[earlyFlag(run.regionId)] = 1; } if (run.hunted && level(run.difficulty) >= 1) count(p, 'hunts_hard'); if (run.doors?.length && level(run.difficulty) >= 1) count(p, 'doors_hard', run.doors.length);
  const lastLegend = loot.items.map((i) => rank(i.rarity) >= rank('legendary')).lastIndexOf(true);
  c.pity = lastLegend >= 0 ? loot.items.length - 1 - lastLegend : (c.pity ?? 0) + loot.items.length; c.stats.kills += loot.kills;
  /** Sofort abgebrochene Läufe zählen nicht: weder als Rückkehr oder Scheitern noch für neue Händlerware. */
  const real = victory || run.cleared.length > 0 || loot.xp > 0;
  if (real) { c.stats.runs++; clearMeal(p); }
  if (victory) {
    c.stats.victories++; const whole = !huntOnly(run); /* Ziele, die vom ganzen Gebiet reden */ if (whole && run.time < 600 && !run.climb && (!run.quest || run.quest.step === 'boss')) count(p, 'swift'); if (whole && run.regionId === 'frostcrown' && !run.frozen) count(p, 'unfrozen'); if (whole && run.regionId === 'lightsands' && !run.scorched) count(p, 'cool'); if (run.sea && !run.sea.sunk && (!run.quest || run.quest.kind === 'pilot' || run.quest.kind === 'boss') /* auf einer Insel fährt niemand Boot */) count(p, 'sea_dry'); if (run.sea && run.sea.lit.length > 2 && (!run.quest || run.quest.step === 'boss') /* ohne Runa zählt es nicht */) count(p, 'signals_all'); if (whole && run.regionId === 'undercity' && !run.heard) count(p, 'quiet_run'); if (run.through && run.bossDown) count(p, 'tunnels'); if (whole && !loot.downs && level(run.difficulty) >= 1) count(p, 'unscathed'); if (counter(p, failedKey)) { count(p, 'return'); delete p.story.flags[COUNTER + failedKey]; }
  } else if (real && !lostHost) { c.stats.deaths++; count(p, failedKey); }

  const quest = real ? bookQuest(p, run, { lost: !victory && !lostHost, before: closed }) : null;
  if (quest?.stageUp) { const g = CHAPTERS[home]!.stages.find((x) => x.story.id === run.quest!.id)!; unlocked.push(home === 'doors' ? `Tür geöffnet: ${g.name}` : `Etappe geschafft: ${g.name}`); if (g.perk) unlocked.push(`${g.perk.name}: ${g.perk.text}`); }
  syncDoors(p);
  const xpGained = Math.round(loot.xp * (1 + xpBonus(p) + (victory ? VICTORY_XP : 0))) + extra, xp = gainXp(p, c, xpGained); keepNear(p, topHere(p)); if (pace().chapters) unlocked.push(...updateUnlocks(p, topHere(p))); if (real) restockMarket(p, c); // erst jetzt: passend zum neuen Level
  for (const id of xp.learnable) { const l = learnables(c).find((x) => x.id === id)!; unlocked.push(l.archive > p.hub.buildings.archive ? `Neu ab Archiv Stufe ${l.archive}: ${l.name}` : `Im Archiv erlernbar: ${l.name}`); }
  if (xp.afterglow) unlocked.push(xp.afterglow > 1 ? `Nachglut: ${xp.afterglow} Belohnungen` : 'Nachglut: Belohnung erhalten');
  const goals = settleGoals(p, c); for (const g of goals) unlocked.push(`Ziel erreicht: ${g.name}`);
  return {
    victory, ...(victory && huntOnly(run) ? { hunted: true } : {}), regionId: run.regionId, difficulty: run.difficulty, time: run.time, kills: loot.kills, damage: loot.damage, secrets: run.secrets, xpGained, levelsGained: xp.levels, kept, lost, itemsKept, itemsLost: 0, unlocked,
    autoSalvaged: scrap.length, goals: goals.map((g) => g.id), ...(worn.length ? { itemsWorn: structuredClone(worn) } : {}), ...(scrap.length ? { salvagedItems: scrap, salvageGain: gain } : {}), ...(lostHost ? { disconnected: true } : {}), ...(quest ? { quest } : {}), ...(climb ? { climb: climb.climb } : {}),
  };
}

// ---------------------------------------------------------------- Umzug auf den Server
/** Der offene Lauf gehört jetzt dem Server oder ist abgerechnet: Er steht nicht mehr im Stand und kann nie wieder gebucht werden. Server und Browser rufen dasselbe. */
export function releaseRun(p: ProfileSave): void { if (!p.openRun) return; p.lastRun = p.openRun.id; delete p.openRun; }
/**
 * Beim Laden liegt ein offener Lauf im Stand: Was gilt? `answer` ist die Auskunft von `GET expedition`, null = der Server war nicht zu erreichen.
 *  - none: kein offener Lauf · book: der Browser rechnet ab wie immer · server: Der Server hat ihn übernommen, `releaseRun` rufen und dessen Abrechnung abwarten
 *  - ask: Er wurde übergeben, aber niemand weiß, ob das ankam. Liegen lassen und später fragen; bis dahin nichts buchen und nichts Neues beginnen, das ihn überschriebe.
 */
export function openRunRule(p: ProfileSave, answer: { known: boolean } | null): 'none' | 'book' | 'server' | 'ask' {
  const r = p.openRun; if (!r) return 'none'; if (p.lastRun === r.id) return 'server'; if (!r.handed) return 'book'; return answer ? (answer.known ? 'server' : 'book') : 'ask';
}
