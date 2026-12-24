import { describe, expect, it } from 'vitest';
import { hero, item, loot, runState } from './meta.helpers';
import { CLASS_IDS, EXPEDITION_REGIONS, type Rarity } from '../src/contracts/ids';
import { BOSS_IDS, DIFFICULTY_IDS } from '../src/contracts/ids';
import { GOALS } from '../src/data/goals';
import { SETS } from '../src/data/legendaries';
import * as A from '../src/meta/actions';
import { buildSetup, collectEffects } from '../src/meta/setup';
import { newCharacter, newProfile } from '../src/meta/profile';
import { openRunRule, releaseRun, updateUnlocks } from '../src/meta/run';
import { repairProfile } from '../src/meta/saving/repair';
import { usePace } from '../src/data/pace';
usePace(false); // prüft die bisherige Stellung, auch wenn CHAPTERS_LIVE an ist

const silent = () => { const h = hero({ level: 5 }); h.p.story.goals = GOALS.map((g) => g.id); return h; };
const bag = (...r: Rarity[]) => r.map((rarity) => item({ rarity, itemLevel: 8 }));

describe('Laufabrechnung', () => {
  it('Sieg: behält alles, dazu Bonus, erster Sieg und Freischaltung', () => {
    const { p, c } = silent(), items = bag('common', 'rare'), l = loot({ xp: 400, resources: { gold: 1000, moonwood: 20 }, items, kills: 70 }), copy = structuredClone(l), s = A.applyRunResult(p, c, runState({ cleared: 10 }), l, true);
    expect(l).toEqual(copy); expect(s).toMatchObject({ victory: true, itemsLost: 0, lost: {}, xpGained: 440, autoSalvaged: 0 }); expect(s.kept.gold).toBe(1150); expect(p.resources).toMatchObject({ gold: 1150, moonwood: 23, shards: 4, essence: 30 }); expect(s.itemsKept).toHaveLength(3); expect(s.itemsKept[0]!.rarity).toBe('epic'); expect(c.inventory).toHaveLength(3);
    expect(p.story.bosses).toEqual({ hollow_stag: 'wanderer' }); expect(p.story.unlockedRegions).toEqual(['woods', 'valtheris']); expect(s.unlocked).toContain('Neues Gebiet: Die Ruinen von Valtheris'); expect(c.stats).toMatchObject({ kills: 70, runs: 1, victories: 1, bosses: 1, deaths: 0 });
    const again = A.applyRunResult(p, c, runState(), loot({ resources: { gold: 100 } }), true); expect(again.itemsKept).toHaveLength(0); expect(again.kept).toEqual({ gold: 115 }); expect(again.unlocked).toEqual([]);
  });
  it('Niederlage: volle Erfahrung, Anteil nach Fortschritt, Seltenstes zuerst', () => {
    const { p, c } = silent(), l = loot({ xp: 300, resources: { gold: 1000, shards: 1 }, items: bag('common', 'legendary', 'uncommon', 'epic', 'common', 'rare') }), early = A.keepShare(p, runState({ cleared: 0 })), late = A.keepShare(p, runState({ cleared: 9 })); expect(early).toBeCloseTo(0.35); expect(late).toBeCloseTo(0.65);
    const s = A.applyRunResult(p, c, runState({ cleared: 0 }), l, false); expect(s.xpGained).toBe(300); expect(s.kept.gold! + s.lost.gold!).toBe(1000); expect(s.kept.gold).toBe(350); expect(s.kept.shards).toBe(1); expect(s.itemsKept.map((i) => i.rarity)).toEqual(['legendary', 'epic', 'rare', 'uncommon', 'common', 'common']); expect(s.itemsLost).toBe(0); expect(p.story.bosses).toEqual({}); expect(c.stats).toMatchObject({ runs: 1, deaths: 1, victories: 0 });
    p.hub.buildings.portal = 3; p.hub.sanctuary.sa_return = 3; expect(A.keepShare(p, runState({ cleared: 20 }))).toBe(0.9); const one = A.applyRunResult(p, c, runState(), loot({ items: bag('common') }), false); expect(one.itemsKept).toHaveLength(1); expect(A.applyRunResult(p, c, runState(), loot(), false)).toMatchObject({ itemsKept: [], itemsLost: 0, kept: {}, lost: {} });
  });
  it('steigt mehrere Level auf und nennt neu Erlernbares', () => { const { p, c } = hero(); const s = A.applyRunResult(p, c, runState(), loot({ xp: 1500 }), false); expect(s.levelsGained).toBe(c.level - 1); expect(s.unlocked).toContain('Im Archiv erlernbar: Feuerflasche'); });
  it('packt Funde auch über das volle Gepäck hinaus ein und hält Kennungen eindeutig', () => {
    const { p, c } = silent(); c.inventory = Array.from({ length: A.INVENTORY_CAP - 1 }, () => item()); const dup = { ...item({ rarity: 'epic' }), uid: c.inventory[0]!.uid }, s = A.applyRunResult(p, c, runState(), loot({ items: [...bag('common', 'uncommon'), dup] }), false);
    expect(c.inventory).toHaveLength(A.INVENTORY_CAP + 2); expect(new Set(c.inventory.map((i) => i.uid)).size).toBe(A.INVENTORY_CAP + 2); expect(s.autoSalvaged).toBe(0); expect(s.salvagedItems).toBeUndefined();
  });
  it('zerlegt erst weit über der Grenze und nur Gewöhnliches, mit Namen und Ertrag', () => {
    const { p, c } = silent(); c.inventory = Array.from({ length: A.BAG_LIMIT - 1 }, () => item()); const items = bag('common', 'uncommon', 'rare', 'epic', 'legendary'), s = A.applyRunResult(p, c, runState({ difficulty: 'veteran' }), loot({ items }), true);
    expect(s.salvagedItems!.map((i) => i.rarity)).toEqual(['uncommon', 'common']); expect(s.autoSalvaged).toBe(2); expect(s.salvageGain!.essence).toBeGreaterThan(0); expect(s.itemsKept.map((i) => i.rarity)).toEqual(['legendary', 'legendary', 'epic', 'rare']); expect(s.unlocked).toContain('Gepäck voll: 2 Funde zerlegt'); expect(c.inventory).toHaveLength(A.BAG_LIMIT + 3);
  });
  it('führt den Pechschutz über Läufe fort', () => { const { p, c } = silent(); A.applyRunResult(p, c, runState(), loot({ items: bag('rare', 'rare') }), false); expect(c.pity).toBe(2); A.applyRunResult(p, c, runState(), loot({ items: bag('rare') }), false); expect(buildSetup(p, c).pity).toBe(3); A.applyRunResult(p, c, runState(), loot({ items: bag('legendary', 'rare') }), false); expect(c.pity).toBe(1); });
  it('erneuert das Händlerangebot nach jedem Lauf', () => { const { p, c } = silent(), a = A.marketOffers(p, c).map((o) => o.item.uid); A.applyRunResult(p, c, runState({ cleared: 1 }), loot(), false); expect(A.marketOffers(p, c).some((o) => a.includes(o.item.uid))).toBe(false); });
  it('gewinnt der Host weiter vorn, öffnen sich Regionen erst der Reihe nach', () => {
    const { p, c } = silent(); A.applyRunResult(p, c, runState({ region: 'sanctum', difficulty: 'nightmare' }), loot(), true); expect(p.story.unlockedRegions).toEqual(['woods']); expect(p.story.bosses.drowned_oracle).toBe('nightmare'); expect(A.entryHint(p, 'valtheris', 'wanderer')).toContain('Wälder');
    A.applyRunResult(p, c, runState({ region: 'woods' }), loot(), true); A.applyRunResult(p, c, runState({ region: 'valtheris' }), loot(), true); expect(p.story.unlockedRegions).toEqual(['woods', 'valtheris', 'sanctum', 'ashlands']); expect(p.story.unlockedDifficulties).toEqual(['wanderer', 'veteran']); expect(A.canEnter(p, 'ashlands', 'veteran')).toBe(true); expect(A.canEnter(p, 'citadel', 'wanderer')).toBe(false); expect(A.entryHint(p, 'woods', 'nightmare')).toContain('Herz der Eclipse');
  });
  it('wertet einen gefallenen Boss auch, wenn der Lauf danach scheitert', () => {
    const { p, c } = silent(), s = A.applyRunResult(p, c, { ...runState({ cleared: 9, difficulty: 'veteran' }), bossDown: true }, loot({ xp: 10, resources: { gold: 100 } }), false); expect(p.story.bosses.hollow_stag).toBe('veteran'); expect(p.story.unlockedRegions).toContain('valtheris'); expect(s.kept.gold).toBe(65); expect(s.itemsKept[0]!.rarity).toBe('legendary'); expect(c.stats).toMatchObject({ deaths: 1, victories: 0, bosses: 1 });
    const b = silent(); b.p.story.flags.boss_hollow_stag = 1; A.applyRunResult(b.p, b.c, runState({ cleared: 9 }), loot({ xp: 10 }), false); expect(b.p.story.bosses.hollow_stag).toBe('wanderer'); const again = A.applyRunResult(b.p, b.c, runState({ cleared: 2, difficulty: 'veteran' }), loot({ xp: 10 }), false); expect(b.p.story.bosses.hollow_stag).toBe('wanderer'); expect(again.itemsKept).toEqual([]);
  });
  it('leitet aus dem Geschichts-Flag höchstens den untersten Grad ab', () => { const { p, c } = silent(); p.story.flags.boss_drowned_oracle = 1; const s = A.applyRunResult(p, c, runState({ region: 'sanctum', difficulty: 'veteran' }), loot(), false); expect(p.story.bosses.drowned_oracle).toBe('wanderer'); expect(s.itemsKept.map((i) => i.rarity)).toEqual(['epic']); });
  it('bietet nach einem Aufstieg Ware für das neue Level an', () => { const { p, c } = hero(); A.applyRunResult(p, c, runState({ cleared: 9 }), loot({ xp: 4000 }), true); expect(c.level).toBeGreaterThan(4); expect(A.marketOffers(p, c).every((o) => o.item.itemLevel >= c.level - 1)).toBe(true); });
  it('rechnet einen Verbindungsabbruch nicht als Niederlage', () => { const { p, c } = silent(), s = A.applyRunResult(p, c, runState({ cleared: 3 }), loot({ xp: 50, resources: { gold: 90 }, items: bag('common', 'rare', 'common') }), false, { disconnected: true }); expect(s).toMatchObject({ victory: false, disconnected: true, itemsLost: 0, lost: {} }); expect(s.kept.gold).toBe(90); expect(c.stats).toMatchObject({ runs: 1, deaths: 0 }); expect(p.story.flags.n_failed_woods).toBeUndefined(); });
  it('zählt sofort abgebrochene Läufe nicht', () => { const { p, c } = hero(), ware = A.marketOffers(p, c); const s = A.applyRunResult(p, c, runState(), loot(), false); expect(s.goals).toEqual([]); expect(c.stats).toMatchObject({ runs: 0, deaths: 0 }); expect(A.marketOffers(p, c)).toEqual(ware); });
  it('bemisst den Lohn des ersten Siegs am Gebiet und am Träger', () => { const top = silent(); top.c.level = 30; expect(A.applyRunResult(top.p, top.c, runState({ region: 'citadel', difficulty: 'eclipse' }), loot(), true).itemsKept[0]!.itemLevel).toBe(46); const low = silent(); low.c.level = 1; expect(A.applyRunResult(low.p, low.c, runState({ region: 'citadel' }), loot(), true).itemsKept[0]!.itemLevel).toBe(6); });
  it('öffnet Schwierigkeitsgrade auch bei starkem Host der Reihe nach', () => { const { p, c } = silent(); A.applyRunResult(p, c, runState({ region: 'citadel', difficulty: 'nightmare' }), loot(), true); expect(p.story.unlockedDifficulties).toEqual(['wanderer']); expect(A.entryHint(p, 'woods', 'eclipse')).toContain('Gefallenen Wächter'); A.applyRunResult(p, c, runState({ region: 'valtheris' }), loot(), true); expect(p.story.unlockedDifficulties).toEqual(DIFFICULTY_IDS); });
  it('nennt gesperrte Fähigkeiten mit nötiger Archivstufe', () => { const { p, c } = hero(); const s = A.applyRunResult(p, c, runState(), loot({ xp: 60000 }), false); for (const l of A.learnables(c)) if (l.level > 1 && l.level <= c.level) expect(s.unlocked).toContain(l.archive ? `Neu ab Archiv Stufe ${l.archive}: ${l.name}` : `Im Archiv erlernbar: ${l.name}`); });
  it('öffnet nach dem Endboss alle Grade der Reihe nach', () => { const p = newProfile(); for (const b of BOSS_IDS) p.story.bosses[b] = 'wanderer'; updateUnlocks(p, 1); expect(p.story.unlockedRegions).toEqual(EXPEDITION_REGIONS); expect(p.story.unlockedDifficulties).toEqual(['wanderer', 'veteran', 'nightmare']); p.story.bosses.eclipse_heart = 'nightmare'; expect(updateUnlocks(p, 1)).toEqual(['Neue Schwierigkeit: Eclipse']); expect(updateUnlocks(p, 1)).toEqual([]); expect(p.story.unlockedDifficulties).toEqual(DIFFICULTY_IDS); });
});

describe('Ziele', () => {
  it('haben eindeutige Kennungen, Belohnung und beginnen bei null', () => { const { p, c } = hero(); expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length); for (const g of GOALS) { expect(Object.keys(g.reward).length).toBeGreaterThan(0); expect(g.progress(newProfile(), c)).toBeLessThan(g.target); } const l = A.goalList(p, c); expect(l).toHaveLength(GOALS.length); expect(JSON.stringify(l)).not.toMatch(/undefined|NaN|null/); });
  it('zahlen genau einmal, auch über Aktionen', () => { const { p, act } = hero({ rich: true }), g = p.resources.moonwood; const r = act(A.upgradeBuilding('smithy')); expect(r.message).toContain('Ziel erreicht: Die Glut nähren'); expect(p.resources.moonwood).toBe(g - 20 + 10); act(A.upgradeBuilding('market')); expect(p.story.goals.filter((x) => x === 'g_hearth')).toHaveLength(1); });
  it('sind alle erreichbar', () => {
    const { p, c } = hero({ level: 30, hub: 3 }); Object.assign(c.stats, { kills: 6000, victories: 20, runs: 30 }); for (const b of BOSS_IDS) p.story.bosses[b] = 'eclipse'; for (const k of ['unscathed', 'swift', 'return', 'mythic']) p.story.flags[`n_${k}`] = 1; p.story.flags.n_legendary = 15; p.story.flags.n_secrets = 10; p.story.lore = Array.from({ length: 30 }, (_, i) => `l${i}`); p.hub.sanctuary = { sa_blood: 5, sa_might: 5 };
    for (const s of ['offhand', 'legs', 'amulet', 'ring'] as const) c.equipment[s === 'ring' ? 'ring1' : s] = item({ slot: s }); c.equipment.ring2 = item({ slot: 'ring' }); for (const piece of SETS[0]!.pieces) c.equipment[piece.slot as 'helm'] = item({ set: SETS[0]!.id, slot: piece.slot }); c.equipment.weapon!.upgrade = 10; A.applyRunResult(p, c, runState(), loot(), true); expect(A.goalList(p, c).filter((g) => !g.done).map((g) => g.id)).toEqual([]);
  });
  it('erkennt Bestleistungen im Lauf', () => { const { p, c } = hero(); A.applyRunResult(p, c, runState({ secrets: 3, cleared: 2 }), loot(), false); A.applyRunResult(p, c, runState({ time: 500, difficulty: 'veteran', secrets: 1 }), loot({ downs: 0 }), true); const done = p.story.goals; expect(done).toEqual(expect.arrayContaining(['g_swift', 'g_unscathed', 'g_return'])); expect(p.story.flags.n_secrets).toBe(4); });
});

describe('Setup für die Simulation', () => {
  it('ist für jede Klasse vollständig, endlich und innerhalb der Grenzen', () => { for (const cls of CLASS_IDS) { const { p, c } = hero({ cls, level: 30, hub: 3 }); for (const s of ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet'] as const) { c.equipment[s] = item({ slot: s, classId: cls, rarity: 'mythic', itemLevel: 50, ...(s === 'helm' || s === 'chest' ? { rarity: 'legendary' as const } : {}) }); c.equipment[s]!.upgrade = 10; } c.attributes.dexterity = 900; const s = buildSetup(p, c); expect(JSON.stringify(s.stats)).not.toMatch(/null|NaN/); expect(s.stats.critChance).toBeLessThanOrEqual(0.75); expect(s.stats.attackSpeed).toBeLessThanOrEqual(1.8); expect(s.stats.resist).toBeLessThanOrEqual(0.6); expect(s.look.weaponTier).toBe(5); expect(s.weapon).toBe(c.equipment.weapon!.weapon); } });
  it('zählt doppelte Legendäre einmal mit dem höheren Wert', () => { const c = newCharacter('x', 'shade'); /* ohne Prägungen, hier geht es nur um die Wirkung */ const a = { ...item({ legendary: 'lg_blood_moon' }), traits: [] }, b = { ...item({ legendary: 'lg_blood_moon' }), traits: [] }; a.legendary!.value = 33; b.legendary!.value = 39; c.equipment.ring1 = a; c.equipment.ring2 = b; expect(collectEffects(c)).toEqual([{ id: 'lg_blood_moon', value: 39 }]); });
  it('übergibt Geschichts-Flags ohne Zählwerke', () => { const { p, c } = hero(); p.story.flags = { boss_hollow_stag: 1, n_secrets: 4 }; expect(buildSetup(p, c).story).toEqual(['boss_hollow_stag']); });
});

describe('Offener Lauf beim Laden', () => {
  const open = (more = {}) => { const { p, c } = hero(); p.openRun = { id: 'r1', characterId: c.id, regionId: 'woods', difficulty: 'wanderer', phase: 'active', time: 60, cleared: [1], secrets: 0, loot: loot(), ...more } as never; return p; };
  it('rechnet der Browser ab, solange er ihn nie übergab', () => { expect(openRunRule(hero().p, null)).toBe('none'); expect(openRunRule(open(), null)).toBe('book'); });
  it('entscheidet nach einer Übergabe der Server; ohne Auskunft bleibt er liegen', () => { const p = open({ handed: 't1' }); expect(openRunRule(p, null)).toBe('ask'); expect(openRunRule(p, { known: false })).toBe('book'); expect(openRunRule(p, { known: true })).toBe('server'); releaseRun(p); expect([p.openRun, p.lastRun]).toEqual([undefined, 'r1']); expect(openRunRule(p, null)).toBe('none'); });
  it('zählt nie zweimal, auch wenn ein älterer Stand ihn wiederbringt', () => { const p = open({ handed: 't1' }); p.lastRun = 'r1'; expect(openRunRule(p, { known: false })).toBe('server'); });
  it('übersteht das Laden mit seinem Vermerk', () => { expect(repairProfile(structuredClone(open({ handed: 't1' }))).profile.openRun).toMatchObject({ id: 'r1', handed: 't1' }); expect(repairProfile(structuredClone(open({ handed: 7 }))).profile.openRun).not.toHaveProperty('handed'); });
});
