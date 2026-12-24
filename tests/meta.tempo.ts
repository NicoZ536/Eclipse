/**
 * Fortschritt über die Spielzeit: Ein Spielstand geht von Null an durch viele Expeditionen, mit echten Spielstand-Aktionen und echten Beutewürfen.
 * Zwei Arten, dieselbe Expedition zu spielen:
 *  - `real`: der Bot läuft sie auf der echten Karte bis zum Portal oder bis zur Niederlage (etwa fünf Rechensekunden je Expedition).
 *  - sonst Hochrechnung: Umfang aus echten Läufen (`SCOPE`), Ausgang nach der Stärke des Helden (`odds`, an den echten Läufen geeicht).
 * Ausgabe: `TEMPO=1 npx vitest run tests/meta.tempo.test.ts`, die echten Läufe zusätzlich mit `TEMPO=real`.
 */
import './meta.helpers';
import { runState } from './meta.helpers';
import { setupFor } from './helpers';
import { DIFF, edge, fresh, manage } from './meta.sim';
import { playRun } from './world.bot';
import type { ClassId, DifficultyId, Rarity, RegionId } from '../src/contracts/ids';
import { BOSS_IDS, BUILDING_IDS, CLASS_IDS, DIFFICULTY_IDS, EXPEDITION_REGIONS, RARITIES, RESOURCE_IDS } from '../src/contracts/ids';
import type { CharacterSave, ProfileSave, RunSummary } from '../src/contracts/meta';
import type { RunPlayerLoot } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';
import { SANCTUARY } from '../src/data/sanctuary';
import { rollChest, rollDrops } from '../src/sim/loot';
import { Regions, Talents } from '../src/sim/registry';
import * as A from '../src/meta/actions';
import { seedIds, seedMeta } from '../src/meta/common';
import { newCharacter, newProfile } from '../src/meta/profile';
import { completeProlog } from '../src/meta/prolog';
import { buildSetup } from '../src/meta/setup';

/** Umfang eines ganzen Laufs auf Gebietslevel 1, gemessen mit `playRun({ full: true })` (docs/FORTSCHRITT.md): Minuten bis zum Portal, Gegner, Eliten, Truhen, Erfahrung, Rohstoffe aus Vorkommen */
export const SCOPE: Record<Exclude<RegionId, 'hub'>, { min: number; foes: number; elites: number; chests: [number, number]; xp: number; ore: number }> = {
  woods: { min: 8.5, foes: 101, elites: 4.8, chests: [0.4, 2.3], xp: 1430, ore: 14 }, valtheris: { min: 9.6, foes: 82, elites: 4.4, chests: [0.4, 2.5], xp: 1690, ore: 14 }, sanctum: { min: 8, foes: 85, elites: 2.8, chests: [0.3, 2.1], xp: 1690, ore: 14 },
  skychain: { min: 9, foes: 90, elites: 4, chests: [0.4, 1], xp: 1700, ore: 0 },
  ashlands: { min: 8.5, foes: 75, elites: 4, chests: [0.4, 2.1], xp: 1880, ore: 14 }, citadel: { min: 8.2, foes: 42, elites: 3.2, chests: [0.8, 1.8], xp: 2020, ore: 14 },
  /* Nebengebiet nach dem Ende der Handlung, geschätzt wie die Zitadelle */ morningland: { min: 8.5, foes: 60, elites: 3.2, chests: [0.8, 1.8], xp: 2150, ore: 14 }, undercity: { min: 8.5, foes: 60, elites: 3.2, chests: [0.8, 1.8], xp: 2100, ore: 14 }, frostcrown: { min: 8.5, foes: 60, elites: 3.2, chests: [0.8, 1.8], xp: 2100, ore: 14 },
  /* im Aufbau, geschätzt wie die Frostkrone */ lightsands: { min: 8.5, foes: 60, elites: 3.2, chests: [0.8, 1.8], xp: 2200, ore: 14 },
  /* wie die Frostkrone, dazu die Fahrten zwischen den Inseln */ mistsea: { min: 11, foes: 72, elites: 3.2, chests: [0.8, 2.4], xp: 2300, ore: 14 },
};
/** Ein Mensch liest, sucht und zögert: Der Bot braucht 7 bis 9 Minuten, angelegt sind die Gebiete auf 10 bis 15. Dazu die Zeit am Feuer. */
export const HUMAN = 1.5, HUB_MIN = 3.5, /** Anfangsfilm und erste Mission, angelegt auf 8 bis 12 Minuten */ PROLOG_MIN = 13;

export interface Mission { n: number; /** Spielstunden bei der Rückkehr */ h: number; region: RegionId; difficulty: DifficultyId; win: boolean; from: number; level: number; odds: number; damage: number; toughness: number; minutes: number; finds: number; /** Funde, die besser waren als das Getragene */ better: number; goals: number; /** Ausbauten, Ränge, Erlerntes und Schmiedestufen in der Pause danach */ built: number; learned: number; ranks: number; forged: number; news: string[]; rarity: number[]; buildings: number; sanctuary: number; gold: number; essence: number; shards: number; forge: number; summary: RunSummary }
export interface Career { cls: ClassId; p: ProfileSave; c: CharacterSave; log: Mission[]; /** Spielstunden, zu denen etwas zum ersten Mal galt */ first: Record<string, number> }
export interface TempoOpts { cls: ClassId; seed: number; /** höchstens so viele Expeditionen */ runs: number; /** 1 = Durchschnitt */ skill?: number; real?: boolean; until?: (r: Career) => boolean; start?: { p: ProfileSave; c: CharacterSave } }

export const learnTalents = (p: ProfileSave, c: CharacterSave, spec: string) => { for (let i = 0; i < 40 && c.talentPoints; i++) { const t = Talents.all().filter((x) => x.classId === c.classId).sort((a, b) => Number(b.spec === spec) - Number(a.spec === spec) || a.row - b.row).find((x) => ['available', 'learned'].includes(A.talentStatus(c, x.id).state)); if (!t || !A.learnTalent(t.id)(p, c).ok) break; } };
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0), worn = (c: CharacterSave) => Object.values(c.equipment).filter((i) => !!i);
/** Aussicht auf einen Sieg. Geeicht an echten Läufen: gleich stark wie das Gebiet heißt knapp drei von vier. */
export const odds = (p: ProfileSave, c: CharacterSave, r: RegionId, d: DifficultyId, skill = 1) => { const e = edge(p, c, r, d), x = Math.min(e.damage, 3) ** 0.5 * Math.min(e.toughness, 3) ** 0.5 * skill; return Math.min(0.97, Math.max(0.02, 0.72 + (x - 1) * 0.9)); };
const areaOf = (r: RegionId, d: DifficultyId) => Regions.get(r).level + DIFF[d].level;

function estimate(p: ProfileSave, c: CharacterSave, r: Exclude<RegionId, 'hub'>, d: DifficultyId, win: boolean, rng: Rng): { loot: RunPlayerLoot; minutes: number; part: number } {
  const s = SCOPE[r], part = win ? 1 : rng.range(0.35, 1), some = (k: number) => Math.floor(k) + (rng.chance(k % 1) ? 1 : 0), w = fresh(r, d, rng.int(1, 1e9)), a = w.addPlayer({ ...setupFor(c.classId), ...buildSetup(p, c) }), times = (k: number, f: () => void) => { for (let i = 0; i < Math.round(k * part); i++) f(); };
  times(s.foes, () => rollDrops(w, 'lost', a.x, a.z, 'normal')); times(some(s.elites), () => rollDrops(w, 'lost', a.x, a.z, 'elite')); times(some(s.chests[0]), () => rollChest(w, a.id, 1, a.x, a.z)); times(some(s.chests[1]), () => rollChest(w, a.id, 2, a.x, a.z)); if (win) { rollDrops(w, 'hollow_stag', a.x, a.z, 'boss'); rollChest(w, a.id, 4, a.x, a.z); }
  const loot = w.lootOf(a.id); for (const k of w.state.pickups) if (k.item) loot.items.push(k.item); else if (k.resource) loot.resources[k.resource] = (loot.resources[k.resource] ?? 0) + k.amount;
  const own = Object.keys(loot.resources).find((k) => !['gold', 'essence', 'shards'].includes(k)) as 'moonwood' | undefined; if (own) loot.resources[own] = (loot.resources[own] ?? 0) + Math.round(s.ore * part);
  const share = win ? 1 : part * 0.72; loot.xp = Math.round(s.xp * share * (1 + (areaOf(r, d) - 1) * 0.14) * DIFF[d].reward); loot.kills = Math.round((s.foes + s.elites) * part); return { loot, minutes: s.min * part, part };
}
export function tempo(o: TempoOpts): Career {
  seedMeta(o.seed); seedIds(o.seed); const rng = new Rng(o.seed * 7 + 1), p = o.start?.p ?? newProfile(), c = o.start?.c ?? newCharacter('Tempo', o.cls), log: Mission[] = [], first: Record<string, number> = {}, out: Career = { cls: o.cls, p, c, log, first };
  if (!o.start) { p.characters.push(c); p.activeCharacter = c.id; } const spec = Talents.all().filter((t) => t.classId === c.classId).map((t) => t.spec)[0]!; let hours = 0;
  if (!o.start) { completeProlog(p, c); hours = PROLOG_MIN / 60; }
  const mark = (k: string, ok = true) => { if (ok && first[k] === undefined) first[k] = hours; };
  const state = () => {
    const b = p.hub.buildings, total = sum(b), eq = worn(c), top = SANCTUARY.filter((s) => !s.group);
    for (let l = 2; l <= c.level; l++) mark(`L${l}`); for (let n = 1; n <= total; n++) mark(`B${n}`); mark('alle Gebäude I', BUILDING_IDS.every((x) => b[x] >= 1)); mark('alle Gebäude II', BUILDING_IDS.every((x) => b[x] >= 2)); mark('Vollausbau', total === 18);
    for (const r of p.story.unlockedRegions) mark(`auf:${r}`); for (const x of BOSS_IDS) for (const d of DIFFICULTY_IDS) if (p.story.bosses[x] && DIFFICULTY_IDS.indexOf(p.story.bosses[x]!) >= DIFFICULTY_IDS.indexOf(d)) mark(`${x}:${d}`); for (const d of p.story.unlockedDifficulties) mark(`Grad:${d}`);
    for (const r of RARITIES) { const n = eq.filter((i) => RARITIES.indexOf(i.rarity) >= RARITIES.indexOf(r)).length; mark(`trägt ${r}`, n >= 1); mark(`trägt 5 ${r}`, n >= 5); mark(`trägt 10 ${r}`, n >= 10); }
    for (const n of [3, 5, 8, 10]) mark(`+${n}`, eq.some((i) => i.upgrade >= n)); mark('alles +10', eq.length === 10 && eq.every((i) => i.upgrade >= 10)); mark('Heiligtum voll', top.every((s) => (p.hub.sanctuary[s.id] ?? 0) >= s.maxRank)); mark('alles erlernt', A.learnables(c).every((l) => c.unlockedAbilities.includes(l.id)));
  };
  /** Fehlt nur ein Rohstoff, tauscht ein Spieler ihn im Heiligtum ein. */
  const barter = () => { for (const b of BUILDING_IDS) { const cost = A.buildingCost(p, b); if (!cost || (cost.gold ?? 0) > p.resources.gold) continue;
    for (const r of RESOURCE_IDS) for (const from of RESOURCE_IDS) { const lack = (cost[r] ?? 0) - p.resources[r], spare = p.resources[from] - (cost[from] ?? 0); if (r === 'gold' || lack <= 0 || spare <= 0 || !A.exchangeable(p, r)) continue; const one = A.exchangeYield(p, from, r, 10000) / 10000, amount = Math.min(Math.floor(spare * 0.7), Math.ceil(lack / one)); if (amount > 0) A.exchange(from, r, amount)(p, c); }
    A.upgradeBuilding(b)(p, c); } };
  const rest = () => { const was = [sum(p.hub.buildings), sum(p.hub.sanctuary), c.unlockedAbilities.length, sum(Object.fromEntries(worn(c).map((i) => [i.uid, i.upgrade]))), p.story.flags.n_forged ?? 0] as const; manage(p, c); barter(); learnTalents(p, c, spec); state(); return { built: sum(p.hub.buildings) - was[0], ranks: sum(p.hub.sanctuary) - was[1], learned: c.unlockedAbilities.length - was[2], forged: (p.story.flags.n_forged ?? 0) - was[4] }; };
  rest();
  for (let n = 1; n <= o.runs && !o.until?.(out); n++) {
    const beatenOn = (r: RegionId) => DIFFICULTY_IDS.indexOf(p.story.bosses[Regions.get(r).boss!] ?? ('' as DifficultyId));
    // Zielwahl: das nächste unbezwungene Gebiet, sobald es vertretbar scheint; die Geschichte zuerst, dann die Grade
    const open = DIFFICULTY_IDS.flatMap((d) => EXPEDITION_REGIONS.filter((r) => A.canEnter(p, r, d)).map((r) => ({ r: r as Exclude<RegionId, 'hub'>, d, w: odds(p, c, r, d, o.skill), fresh: /* die Kette hat keinen Boss und ist nie „noch offen“ */ !!Regions.get(r).boss && beatenOn(r) < DIFFICULTY_IDS.indexOf(d) })));
    const story = (x: { d: DifficultyId; fresh: boolean }) => Number(x.d === 'wanderer' && x.fresh), good = open.filter((x) => x.w >= (x.d === 'wanderer' || p.story.bosses.eclipse_heart ? 0.5 : 0.75)).sort((a, b) => story(b) - story(a) || Number(b.fresh) - Number(a.fresh) || (a.fresh ? 1 : -1) * (areaOf(a.r, a.d) - areaOf(b.r, b.d))), go = good[0] ?? open.sort((a, b) => b.w - a.w)[0]!, e = edge(p, c, go.r, go.d), from = c.level;
    let win: boolean, loot: RunPlayerLoot, minutes: number, part: number;
    if (o.real) {
      const r = playRun({ region: go.r, difficulty: go.d, seed: o.seed * 1000 + n, full: true, setups: [buildSetup(p, c)], companion: c.classId === 'guardian' ? 'c_healer' : 'c_guardian' }), w = r.w; win = r.phase === 'victory'; loot = w.lootOf(w.players[0]!.id); minutes = r.minutes; part = Math.min(1, w.state.run.cleared.length / 9); if (win) loot.items = [...loot.items];
    } else { win = rng.chance(go.w); ({ loot, minutes, part } = estimate(p, c, go.r, go.d, win, rng)); }
    const summary = A.applyRunResult(p, c, runState({ region: go.r, difficulty: go.d, cleared: Math.round(9 * part), time: minutes * HUMAN * 60 }), loot, win); hours += (minutes * HUMAN + HUB_MIN) / 60;
    const better = summary.itemsKept.filter((i) => { const d = A.compareItem(p, c, i); return !!d && d.damage + d.toughness * 0.7 > 0.8; }).length, rarity = RARITIES.map((r) => summary.itemsKept.filter((i) => i.rarity === r).length); RARITIES.forEach((r, i) => mark(`findet ${r}`, rarity[i]! > 0));
    const did = rest(), eq = worn(c);
    log.push({ n, h: hours, region: go.r, difficulty: go.d, win, from, level: c.level, odds: go.w, ...e, minutes, finds: summary.itemsKept.length, better, goals: summary.goals?.length ?? 0, ...did, news: summary.unlocked.filter((t) => /^Neue/.test(t)), rarity, buildings: sum(p.hub.buildings), sanctuary: sum(p.hub.sanctuary), gold: p.resources.gold, essence: p.resources.essence, shards: p.resources.shards, forge: eq.reduce((s, i) => s + i.upgrade, 0), summary });
  }
  return out;
}
export const logTable = (r: Career): string => [`${r.cls}`, '  n   Std Gebiet     Grad      Erg Level  Aussicht Schad. Zäh.  | Funde besser | Bau Heil Schm Gold Ess Spl | getan', ...r.log.map((l) => `${String(l.n).padStart(3)} ${l.h.toFixed(1).padStart(5)} ${l.region.padEnd(10)} ${l.difficulty.padEnd(9)} ${l.win ? 'Sieg' : ' –  '} ${String(l.from).padStart(2)}→${String(l.level).padEnd(2)}  ${l.odds.toFixed(2)}   ${l.damage.toFixed(2)}  ${l.toughness.toFixed(2)}  | ${l.rarity.join('/').padEnd(14)} ${String(l.better).padStart(2)} | ${String(l.buildings).padStart(2)} ${String(l.sanctuary).padStart(2)} ${String(l.forge).padStart(3)} ${l.gold} ${l.essence} ${l.shards} | ${[l.built && `${l.built} Bau`, l.ranks && `${l.ranks} Rang`, l.learned && `${l.learned} erlernt`, l.forged && `${l.forged} geschmiedet`, l.goals && `${l.goals} Ziele`, ...l.news].filter(Boolean).join(', ')}`)].join('\n');
/** Mittel über mehrere Laufbahnen; `–`, wenn eine es nie erreicht */
export const when = (l: Career[], k: string): string => { const v = l.map((r) => r.first[k]).filter((x): x is number => x !== undefined); return !v.length ? '–' : `${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}${v.length < l.length ? ` (${v.length}/${l.length})` : ''}`; };
export const MILESTONES = ['L2', 'L5', 'L10', 'L15', 'L20', 'L25', 'L30', 'B1', 'B3', 'alle Gebäude I', 'alle Gebäude II', 'Vollausbau', 'hollow_stag:wanderer', 'fallen_guardian:wanderer', 'drowned_oracle:wanderer', 'ash_tyrant:wanderer', 'eclipse_heart:wanderer', 'Grad:veteran', 'Grad:nightmare', 'Grad:eclipse', 'eclipse_heart:eclipse', 'findet epic', 'findet legendary', 'findet mythic', 'trägt 5 epic', 'trägt 5 legendary', 'trägt 10 legendary', 'trägt mythic', '+5', '+8', '+10', 'alles +10', 'alles erlernt', 'Heiligtum voll'] as const;
export const CLASSES = CLASS_IDS; export type { Rarity };
