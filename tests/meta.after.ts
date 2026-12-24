/**
 * Was nach Kapitel 5 passiert: Ein Held aus `meta.passage.ts` spielt die Etappen der Reihe nach, jede Expedition mit dem Laufbot auf einer echten Karte, mit echter Beute und echten Spielstand-Aktionen.
 * Ausgabe: `node e2e/etappenkurve.mjs <ordner>` (docs/befunde/fortschritt-etappen.md).
 */
import './meta.helpers';
import { runState } from './meta.helpers';
import type { ClassId, DifficultyId, DoorId, RegionId, ResourceId } from '../src/contracts/ids';
import { DIFFICULTY_IDS, RARITIES, RESOURCE_IDS } from '../src/contracts/ids';
import type { CharacterSave, ItemInstance, ProfileSave } from '../src/contracts/meta';
import type { RunPlayerLoot, RunState, SimEvent } from '../src/contracts/sim';
import * as A from '../src/meta/actions';
import { boardList } from '../src/meta/board';
import { doorFor } from '../src/meta/doors';
import { seedIds, seedMeta } from '../src/meta/common';
import { updateUnlocks } from '../src/meta/run';
import { buildSetup } from '../src/meta/setup';
import { DOORS } from '../src/data/doors';
import { rank } from '../src/data/items';
import { LEG } from '../src/data/chain';
import { DOORS_READY, FROST_READY, HUNTS_READY, LIGHT_READY, CHAIN_READY, SEA_READY, UNDERCITY_READY, MORNING_READY } from '../src/data/stages';
import { storyOf } from '../src/sim/world/api';
import { Regions, Talents } from '../src/sim/registry';
import type { World } from '../src/sim/World';
import { climb } from './climb.bot';
import { against, liftOf, tend } from './meta.passage';
import { DIFF } from './meta.sim';
import { odds } from './meta.tempo';
import { playRun } from './world.bot';

const READY = [FROST_READY, DOORS_READY, HUNTS_READY, LIGHT_READY, CHAIN_READY, SEA_READY, UNDERCITY_READY, MORNING_READY];
/** Neue Gebiete je Etappe; Türen und Jagden spielen in alten Gebieten */
export const STAGE_REGION: Partial<Record<number, RegionId>> = { 1: 'frostcrown', 4: 'lightsands', 5: 'skychain', 6: 'mistsea', 7: 'undercity' as RegionId, 8: 'morningland' };
/** Ein Mensch braucht länger als der Bot, dazu die Zeit am Feuer (docs/FORTSCHRITT.md) */
const HUMAN = 1.5, HUB_MIN = 4;

export interface Trip {
  stage: number; region: RegionId; difficulty: DifficultyId; what: string; win: boolean; minutes: number; downs: number; level: number; to: number; area: number;
  /** Stärke gegenüber dem Gebiet beim Aufbruch */ damage: number; toughness: number; /** mittleres Gegenstandslevel und Schmiedestufen beim Aufbruch */ gear: number; forge: number;
  /** verlorenes Leben des Helden je Botminute in Vielfachen seines Lebens: So hart war es, auch wenn niemand fiel */ hurt: number; /** Sekunden im Bosskampf */ boss: number;
  finds: number; /** Funde, die bei gleicher Schmiedestufe besser wären */ better: number; /** Plätze, die danach ein Fund dieses Laufs füllt */ wore: number; /** so viel stärker macht das neu Getragene */ lift: number; rarity: number[]; named: string[]; /** getragene Einzelstücke und Set-Teile von früher */ old: number;
  income: Partial<Record<ResourceId, number>>; left: Partial<Record<ResourceId, number>>; xp: number; stuck: string;
}
const worn = (c: CharacterSave) => Object.values(c.equipment).filter((i): i is ItemInstance => !!i), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const special = (i: ItemInstance) => !!i.legendary || !!i.setId;

export function after(o: { p: ProfileSave; seed: number; /** Siege je neuem Gebiet */ wins?: number; upTo?: number; from?: number; onTrip?: (t: Trip) => void }): { p: ProfileSave; c: CharacterSave; log: Trip[] } {
  const p = o.p, c = p.characters.find((x) => x.id === p.activeCharacter)!, log: Trip[] = [], spec = Talents.all().find((t) => t.classId === c.classId)!.spec, has = (f: string) => !!p.story.flags[f]; seedMeta(o.seed); seedIds(o.seed); let n = 0;
  const go = (stage: number, region: RegionId, what: string, difficulty: DifficultyId, extra: { door?: DoorId } = {}) => {
    const seed = o.seed * 10000 + ++n * 13, door = extra.door ? { id: extra.door as DoorId } : doorFor([Object.keys(p.story.flags)], region, seed).door;
    const setup = buildSetup(p, c), companion = c.classId === 'guardian' ? 'c_healer' as const : 'c_guardian' as const, area = Regions.get(region).level + DIFF[difficulty].level, e = against(p, c, area), from = c.level, gear = mean(worn(c).map((i) => i.itemLevel)), forge = worn(c).reduce((s, i) => s + i.upgrade, 0);
    let pain = 0, bossT = 0; const watch = (x: World, ev: readonly SimEvent[]) => { const q = x.players[0]!; for (const h of ev) if (h.type === 'hit' && h.dstId === q.id && h.amount > 0) pain += h.amount / q.stats.maxHp; if (x.state.run.bossId) bossT += 1 / 60; };
    let w: World, minutes: number, downs: number, stuck = '';
    if (region === 'skychain') { const r = climb({ setups: [setup], companion, seed, home: LEG * 2, maxMin: 45, watch }); w = r.w; minutes = r.minutes; downs = r.downs; stuck = r.stuck; }
    else { const r = playRun({ region, difficulty, seed, full: region !== 'mistsea', setups: [setup], companion, maxMin: 40, ...(door ? { door } : {}), bot: { stages: stage === 2 || stage === 3 }, watch: (x, _me, ev) => watch(x, ev) }); w = r.w; minutes = r.minutes; downs = r.downs; stuck = r.stuck || (r.phase === 'active' ? 'Zeit' : ''); }
    const run = w.state.run, me = w.players[0]!, win = run.phase === 'victory', loot: RunPlayerLoot = w.lootOf(me.id); for (const f of storyOf(w, me.id)) p.story.flags[f] ??= 1; if (has('door_lodge')) p.story.flags.talk_guest_lodge ??= 1; /* Jorids Gespräch im Hof */
    const summary = A.applyRunResult(p, c, { ...runState({ region, difficulty, cleared: run.cleared.length, time: run.time }), ...run } as RunState, loot, win), kept = summary.itemsKept, ids = new Set(kept.map((i) => i.uid)), before = structuredClone(c.equipment);
    const better = kept.filter((i) => { const s = A.targetSlot(c, i), d = s && A.compareItem(p, c, { ...i, upgrade: Math.max(i.upgrade, (c.equipment[s]?.upgrade ?? 0) - 1) }); return !!d && d.damage + d.toughness * 0.7 > 0.8; }).length; tend(p, c, spec); if (has('links_11')) p.story.flags.talk_jorid_done ??= 1; updateUnlocks(p, c.level);
    const t: Trip = { stage, region, difficulty, what, win, minutes, downs, level: from, to: c.level, area, ...e, gear, forge, hurt: pain / Math.max(0.1, minutes), boss: Math.round(bossT), finds: kept.length, better, wore: worn(c).filter((i) => ids.has(i.uid)).length, lift: liftOf(p, c, before), rarity: RARITIES.map((r) => kept.filter((i) => i.rarity === r).length), named: kept.filter((i) => rank(i.rarity) >= rank('legendary')).map((i) => i.legendary?.id ?? `${i.setId}:${i.slot}`), old: worn(c).filter((i) => special(i) && i.itemLevel < 26).length, income: { ...summary.kept }, left: Object.fromEntries(RESOURCE_IDS.map((r) => [r, p.resources[r]])), xp: summary.xpGained, stuck };
    log.push(t); o.onTrip?.(t); return t;
  };
  /** Der schwerste Grad, den sich ein vernünftiger Spieler in einem alten Gebiet zutraut */
  const dare = (r: RegionId): DifficultyId => [...DIFFICULTY_IDS].reverse().find((d) => d === 'wanderer' || (A.canEnter(p, r, d) && odds(p, c, r, d) >= 0.9))!;
  const until = (ok: () => boolean, f: () => unknown, most: number) => { for (let k = 0; k < most && !ok(); k++) f(); return ok(); };
  tend(p, c, spec); updateUnlocks(p, c.level);
  for (let s = o.from ?? 1; s <= (o.upTo ?? 8); s++) {
    const region = STAGE_REGION[s]; if (!READY[s - 1] || (region && !Regions.find(region))) continue; // E7 liegt noch auf ihrem eigenen Zweig
    if (s === 2) for (const d of Object.values(DOORS)) until(() => has(`door_${d.id}`), () => go(s, d.region, d.id, dare(d.region), { door: d.id }), 4);
    else if (s === 3) { for (let k = 0; k < 30 && !has('links_11'); k++) { const list = boardList(p), h = list.hunts.find((x) => x.open && !x.done); if (!h) break; const jobs = list.jobs.filter((j) => !j.done && (!j.def.region || j.def.region === h.def.region)); A.pickHunt(h.def.id)(p, c); A.pickJob(jobs[0]?.def.id ?? null)(p, c); go(s, h.def.region, `${h.def.id}${jobs[0] ? ` + ${jobs[0].def.id}` : ''}`, dare(h.def.region)); } A.pickHunt(null)(p, c); A.pickJob(null)(p, c); }
    else if (region) { let wins = 0; for (let k = 0; k < 9 && wins < (o.wins ?? 2); k++) if (go(s, region, 'Gebiet', 'wanderer').win) wins++; }
  }
  return { p, c, log };
}
/** Menschliche Stunden einer Reihe von Läufen */
export const hoursOf = (l: readonly Trip[]) => l.reduce((s, t) => s + (t.minutes * HUMAN + HUB_MIN) / 60, 0);
export type { ClassId };
