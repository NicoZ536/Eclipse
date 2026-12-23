/**
 * Kampfprobe für Einzelstücke und Sets: ein gewachsener Held aus der Laufbahn, überall Episches seines Levels, dazu das Stück einmal mit und einmal ohne seine Wirkung.
 * Gemessen wird gegen zwei Bosse und auf einem ganzen Auftrag (Bots, echte Karten). Ausgabe: `TRIAL=1/4 npx vitest run tests/loot.trial.test.ts`, vier Teile nebeneinander.
 */
import type { ClassId, EquipSlot, RegionId } from '../src/contracts/ids';
import { CLASS_IDS } from '../src/contracts/ids';
import type { CharacterSave, ItemInstance, ProfileSave } from '../src/contracts/meta';
import type { SimEvent } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';
import { CHAPTERS } from '../src/data/chapters';
import { withPace } from '../src/data/pace';
import { findBase, generateItem } from '../src/data/items';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { SETS } from '../src/data/legendaries';
import { Regions } from '../src/sim/registry';
import type { World } from '../src/sim/World';
import { seedMeta } from '../src/meta/common';
import { newCharacter, newProfile } from '../src/meta/profile';
import { completeProlog } from '../src/meta/prolog';
import { buildSetup } from '../src/meta/setup';
import { arenaWorld, drive } from './ai.bot';
import { tempo } from './meta.tempo';
import { playRun } from './world.bot';

export interface Kit { id: string; classes: readonly ClassId[]; level: number; /** Bosse und Gebiet des Auftrags */ bosses: [RegionId, RegionId]; run: RegionId; gear(cls: ClassId): Partial<Record<EquipSlot, ItemInstance>> }
export interface Trial { /** Schaden des Helden und seiner Beschworenen je Sekunde Kampf */ dps: number; /** Schaden der ganzen Gruppe je Sekunde */ team: number; /** verlorenes und zurückgewonnenes Leben je Sekunde in Teilen des Höchstwerts, Trank nicht gezählt */ loss: number; heal: number; /** dasselbe beim Gefährten */ mate: number; /** getrunkene Tränke und Stürze */ drinks: number; downs: number; /** Kampfsekunden */ sec: number; won: number }
/** träger als der übliche Bot, näher an einem Menschen: So wird er auch getroffen */
const PACE = { react: 0.42, alert: 0.65, slack: 0.2 };
const STAGE: Record<string, { level: number; bosses: [RegionId, RegionId]; run: RegionId }> = {
  early: { level: 11, bosses: ['valtheris', 'sanctum'], run: 'valtheris' }, mid: { level: 15, bosses: ['sanctum', 'ashlands'], run: 'sanctum' }, late: { level: 19, bosses: ['ashlands', 'citadel'], run: 'ashlands' }, end: { level: 25, bosses: ['ashlands', 'citadel'], run: 'citadel' },
};
const stageOf = (from: string | undefined, mythic?: boolean) => STAGE[mythic ? 'end' : !from ? 'mid' : ['woods', 'hollow_stag', 'valtheris', 'fallen_guardian'].includes(from) ? 'early' : ['ashlands', 'ash_tyrant'].includes(from) ? 'late' : ['citadel', 'eclipse_heart'].includes(from) ? 'end' : 'mid']!;
const slotOf = (slot: string): EquipSlot => (slot === 'ring' ? 'ring1' : slot) as EquipSlot;
const make = (cls: ClassId, level: number, o: Partial<Parameters<typeof generateItem>[1]>, seed = 5) => generateItem(new Rng(seed), { itemLevel: level, classId: cls, rarity: 'epic', ...o });
export const KITS: Kit[] = [
  ...LEGENDARIES.map((l): Kit => ({ id: l.id, classes: l.classes ?? CLASS_IDS, ...stageOf(l.from, !!l.mythic), gear: (cls) => { const lvl = stageOf(l.from, !!l.mythic).level, it = make(cls, Math.max(lvl, l.mythic ? 24 : 1), { legendary: l.id }); it.legendary!.value = l.value; return { [slotOf(l.slot)]: it }; } })),
  ...SETS.map((s): Kit => ({ id: `set_${s.id}`, classes: CLASS_IDS, ...stageOf(s.from), gear: (cls) => Object.fromEntries(s.pieces.map((p, i) => [slotOf(p.slot), make(cls, stageOf(s.from).level, { set: s.id, slot: p.slot }, 5 + i)])) })),
];
const grown = new Map<string, { p: ProfileSave; c: CharacterSave }>();
/** Held mit den Talenten, Fähigkeiten und dem Heiligtum, die er auf diesem Level hat */
function veteran(cls: ClassId, level: number) {
  const key = `${cls}${level}`; let r = grown.get(key); if (!r) { const t = withPace(true, () => { const p = newProfile(), c = newCharacter('Probe', cls); c.id = `probe-${cls}`; /* die Kennung bestimmt das Angebot des Händlers */ p.characters.push(c); p.activeCharacter = c.id; seedMeta(3); completeProlog(p, c); return tempo({ cls, seed: 3, runs: 120, start: { p, c }, until: (x) => x.c.level >= level }); }); r = { p: t.p, c: t.c }; grown.set(key, r); } return structuredClone(r);
}
const SLOTS = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring1', 'ring2'] as const;
/** `bare`: dieselben Stücke mit denselben Werten, nur ohne die besondere Wirkung */
export function dress(kit: Kit, cls: ClassId, bare: boolean) {
  const { p, c } = veteran(cls, kit.level), own = kit.gear(cls), weapon = own.weapon ? findBase(own.weapon.baseId)?.weapon ?? own.weapon.weapon : undefined;
  SLOTS.forEach((slot, i) => { const it = structuredClone(own[slot]) ?? make(cls, kit.level, { slot: slot.startsWith('ring') ? 'ring' : (slot as 'helm'), ...(slot === 'weapon' && weapon ? { weapon } : {}) }, 40 + i); it.uid = `t${i}`; it.traits = []; it.upgrade = 3; if (bare && own[slot]) { it.legendary = null; delete it.setId; } c.equipment[slot] = it; });
  return buildSetup(p, c);
}
/** Zählt mit: Treffer der Gruppe, Leben des Helden und des Gefährten je Schritt */
function scale() {
  const s = { own: 0, team: 0, lost: 0, heal: 0, mate: 0, drinks: 0, downs: 0 }; let hp = -1, mateHp = -1, potions = -1;
  const take = (w: World, id: number, ev: SimEvent[]) => {
    const h = w.actor(id)!, mate = w.state.actors.find((a) => a.kind === 'companion');
    for (const e of ev) { if (e.type === 'downed' && e.actorId === id) s.downs++; if (e.type !== 'hit') continue; const src = w.actor(e.srcId); if (src?.team !== 'heroes') continue; s.team += e.amount; if (src.id !== mate?.id) s.own += e.amount; }
    const now = h.hp / h.stats.maxHp, drank = potions >= 0 && h.potions < potions; if (hp >= 0) { if (now < hp) s.lost += hp - now; else if (!drank) s.heal += now - hp; } if (drank) s.drinks++; hp = now; potions = h.potions;
    if (mate) { const m = mate.hp / mate.stats.maxHp; if (mateHp >= 0 && m < mateHp) s.mate += mateHp - m; mateHp = m; }
  };
  return { take, done: (sec: number, all: number, won: boolean): Trial => ({ dps: s.own / sec, team: s.team / sec, loss: s.lost / sec, heal: s.heal / sec, mate: s.mate / sec, drinks: s.drinks, downs: s.downs, sec: all, won: Number(won) }) };
}
export function bossTrial(kit: Kit, cls: ClassId, region: RegionId, seed: number, bare: boolean): Trial {
  const w = arenaWorld({ region, seed, r: 17 }), p = w.addPlayer(dress(kit, cls, bare)), m = scale(); w.addCompanion(p.id, cls === 'soulcaller' ? 'c_guardian' : 'c_healer', kit.level); w.rng = new Rng(seed * 31 + 1);
  const b = w.spawnEnemy(Regions.get(region).boss!, 40, 31, { level: kit.level + 1, roomId: 0 }); w.state.run.bossId = b.id; let t = 0;
  for (; t < 300 && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) { drive(w, p, { ...PACE, seed }); w.step(); m.take(w, p.id, w.drain()); }
  return m.done(t, t, b.dead);
}
export function runTrial(kit: Kit, cls: ClassId, seed: number, bare: boolean): Trial {
  const ch = CHAPTERS[kit.run]!, q = ch.pool.filter((x) => x.kind === 'seals' || x.kind === 'hunt')[seed % 2]!, m = scale();
  const r = playRun({ region: kit.run, seed: 100 + seed, setups: [dress(kit, cls, bare)], maxMin: 16, companion: cls === 'soulcaller' ? 'c_guardian' : 'c_healer', bot: { ...PACE, seed }, quest: { id: q.id, kind: q.kind, step: 'free', stage: 0, level: kit.level, site: q.sites[0]!, ...(q.foe ? { foe: q.foe } : {}) }, watch: (w, me, ev) => m.take(w, me.id, ev) });
  const sec = Math.max(1, r.fights.reduce((s, f) => s + f.sec, 0)); return m.done(sec, r.minutes * 60, r.phase === 'victory');
}
