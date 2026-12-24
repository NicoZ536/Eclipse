/** Tempo des Fortschritts (docs/FORTSCHRITT.md). `TEMPO=1` gibt die Messung aus, `TEMPO=real` spielt dazu je Klasse eine Laufbahn auf echten Karten. */
import { describe, expect, it } from 'vitest';
import { hero, loot, runState } from './meta.helpers';
import { CLASSES, MILESTONES, logTable, tempo, when, type Career } from './meta.tempo';
import { BUILDING_IDS, CAPTAIN_IDS, DOOR_IDS, EXPEDITION_REGIONS, SMITH_IDS, STORY_REGIONS } from '../src/contracts/ids';
import { CURVES, DIFFICULTY_FROM, REGION_FROM, pace, usePace, xpForLevel } from '../src/data/pace';
import { EARLY_REGIONS, earlyFlag } from '../src/data/stages';
import { Regions } from '../src/sim/registry';
import { restoreRaw } from '../src/meta/saving/envelope';
import * as A from '../src/meta/actions';
import { barOf, carryXp, gainXp } from '../src/meta/progress';
import { newCharacter, newProfile } from '../src/meta/profile';
import { completeProlog } from '../src/meta/prolog';
import { buildSetup } from '../src/meta/setup';
import { waitFlag } from '../src/data/story/types';
import { repairProfile } from '../src/meta/saving/repair';

usePace(true); // die neue Stellung, siehe CHAPTERS_LIVE

const MODE = process.env.TEMPO;
it.runIf(MODE)('Messung', () => {
  const real = MODE === 'real', l = CLASSES.flatMap((cls) => (real ? [1] : [1, 2, 3]).map((seed) => tempo({ cls, seed, runs: real ? 24 : 100, real })));
  console.log([...(real ? l.map(logTable) : [logTable(l[0]!)]), ...MILESTONES.map((m) => `${m.padEnd(26)} ${when(l, m).padStart(14)}`)].join('\n'));
}, 1_800_000);

describe('Erfahrungskurve', () => {
  it('beginnt schnell und wird stetig steiler', () => {
    expect(xpForLevel(1)).toBeLessThanOrEqual(500); // auch eine gescheiterte erste Expedition reicht für Level 2
    for (let l = 2; l < A.MAX_LEVEL; l++) { expect(xpForLevel(l)).toBeGreaterThan(xpForLevel(l - 1)); expect(xpForLevel(l + 1) - xpForLevel(l)).toBeGreaterThanOrEqual(xpForLevel(l) - xpForLevel(l - 1) - 10); expect(xpForLevel(l)).toBeGreaterThan(CURVES[1]!.level(l)); }
  });
});

describe('Vorhandene Spielstände', () => {
  const old = (level: number, xp: number) => { const { p, c } = hero({ level }); c.xp = xp; delete c.xpCurve; return { p, c }; };
  it('behalten Level und den Anteil des angefangenen Balkens', () => {
    for (let level = 1; level <= A.MAX_LEVEL; level++) { const full = level === A.MAX_LEVEL ? CURVES[1]!.afterglow : CURVES[1]!.level(level); for (const part of [0, 0.25, 0.5, 0.99]) { const xp = Math.floor(full * part), k = repairProfile(structuredClone(old(level, xp).p)).profile.characters[0]!; expect(k.level).toBe(level); expect(k.xpCurve).toBe(pace().curve); expect(k.xp / barOf(level)).toBeCloseTo(xp / full, 2); expect(k.xp).toBeLessThan(barOf(level)); } }
  });
  it('werden genau einmal umgerechnet, auf jedem Weg gleich', () => {
    const { p } = old(12, 2000), once = repairProfile(structuredClone(p)).profile, xp = once.characters[0]!.xp; expect(xp).toBeGreaterThan(2000); expect(repairProfile(structuredClone(once)).profile.characters[0]!.xp).toBe(xp); expect(restoreRaw(structuredClone(p), p.version).profile.characters[0]!.xp).toBe(xp); expect(restoreRaw(structuredClone(once), once.version).profile.characters[0]!.xp).toBe(xp);
  });
  it('nehmen auch an der Grenze keinen Aufstieg vorweg', () => { for (const level of [1, 7, 29, 30]) for (const xp of [-5, 0, 1e9]) { const v = carryXp(level, xp, undefined); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(barOf(level)); const { p, c } = hero({ level }); c.xp = v; expect(gainXp(p, c, 0)).toMatchObject({ levels: 0, afterglow: 0 }); } expect(carryXp(9, 77, pace().curve)).toBe(77); expect(carryXp(9, 77, 'x')).toBe(carryXp(9, 77, 1)); });
  it('behalten offene Gebiete, Gebäude und Schmiedestufen auch unterhalb der neuen Schwellen', () => {
    const { p, c } = old(5, 100); p.story.unlockedRegions = [...EXPEDITION_REGIONS]; p.story.unlockedDifficulties = ['wanderer', 'veteran']; for (const b of BUILDING_IDS) p.hub.buildings[b] = 3; c.equipment.weapon!.upgrade = 10;
    const r = repairProfile(structuredClone(p)).profile; expect(r.story.unlockedRegions).toEqual(EXPEDITION_REGIONS); expect(r.story.unlockedDifficulties).toEqual(['wanderer', 'veteran']); expect(r.hub.buildings).toEqual(p.hub.buildings); expect(r.characters[0]!.equipment.weapon!.upgrade).toBe(10); expect(A.canEnter(r, 'citadel', 'veteran')).toBe(true);
  });
});

describe('Freischaltungen', () => {
  const beat = (p: ReturnType<typeof hero>['p'], c: ReturnType<typeof hero>['c'], region: 'woods' | 'valtheris', xp = 0) => A.applyRunResult(p, c, runState({ region, cleared: 9 }), loot({ xp }), true);
  it('ein Gebiet öffnet sich nach dem Boss, sobald das Level reicht, auch nach einer Niederlage', () => {
    const { p, c } = hero(), s = beat(p, c, 'woods'); expect(s.unlocked.join()).not.toContain('Neues Gebiet'); expect(A.entryHint(p, 'valtheris', 'wanderer')).toBe('Öffnet sich ab Level 4'); expect(A.entryHint(p, 'sanctum', 'wanderer')).toContain('Valtheris'); expect(A.waitingHere(p)).toEqual({ id: 'valtheris', from: 4 });
    c.level = 3; c.xp = xpForLevel(3) - 1; const t = A.applyRunResult(p, c, runState({ cleared: 2 }), loot({ xp: 5 }), false); expect(c.level).toBe(4); expect(t.unlocked).toContain('Neues Gebiet: Die Ruinen von Valtheris'); expect(A.waitingHere(p)).toBeNull();
  });
  it('Grade folgen ebenso einzeln, vorhandene Spielstände behalten ihre', () => {
    const { p, c } = hero({ level: 12 }); for (const r of EXPEDITION_REGIONS) p.story.bosses[Regions.get(r).boss!] = 'wanderer'; A.applyRunResult(p, c, runState({ cleared: 3 }), loot({ xp: 5 }), false); expect(p.story.unlockedDifficulties).toEqual(['wanderer', 'veteran']); expect(A.entryHint(p, 'woods', 'nightmare')).toBe(`Öffnet sich ab Level ${DIFFICULTY_FROM.nightmare}`);
    c.level = DIFFICULTY_FROM.nightmare!; p.story.bosses.eclipse_heart = 'nightmare'; A.applyRunResult(p, c, runState({ cleared: 3 }), loot({ xp: 5 }), false); expect(p.story.unlockedDifficulties).toEqual(['wanderer', 'veteran', 'nightmare']); c.level = DIFFICULTY_FROM.eclipse!; const s = A.applyRunResult(p, c, runState({ cleared: 3 }), loot({ xp: 5 }), false); expect(s.unlocked).toContain('Neue Schwierigkeit: Eclipse');
  });
  it('die Bewohner erfahren, dass für ein Gebiet noch Level fehlt; gespeichert wird das nie', () => {
    const { p, c } = hero(); expect(buildSetup(p, c).story!.join()).not.toContain('wait_'); beat(p, c, 'woods'); expect(buildSetup(p, c).story).toContain(waitFlag('valtheris')); c.level = 4; expect(buildSetup(p, c).story!.join()).not.toContain('wait_'); expect(Object.keys(p.story.flags).join()).not.toContain('wait_');
  });
  it('die erste Mission hebt auf Level 2, ohne den Balken zu füllen', () => { const p = newProfile(), c = newCharacter('Neu', 'shade'); p.characters.push(c); completeProlog(p, c); expect([c.level, c.xp, c.attributePoints, c.talentPoints, c.xpCurve]).toEqual([2, 0, 3, 1, pace().curve]); expect(completeProlog(p, c)).toBe(false); expect(c.level).toBe(2); });
  it('das höchste Level im Spielstand zählt, Boss und Level sind beide nötig', () => {
    const a = hero({ level: 30 }); A.applyRunResult(a.p, a.c, runState({ cleared: 3 }), loot({ xp: 5 }), false); expect(a.p.story.unlockedRegions).toEqual(['woods']);
    const { p, c } = hero(); p.characters.push({ ...structuredClone(c), id: 'zwei', level: 9 }); beat(p, c, 'woods'); expect(p.story.unlockedRegions).toEqual(['woods', 'valtheris']);
  });
  it('kein Gebiet verlangt mehr Level, als dort empfohlen ist, und Schwellen steigen', () => { let last = 1; for (const r of STORY_REGIONS.slice(1)) { const from = REGION_FROM[r]!; expect(from).toBeGreaterThan(last); expect(from).toBeLessThanOrEqual(Regions.get(r).level); last = from; } });
  it('nennt nach jeder Expedition die nächsten Schritte', () => {
    const { p, c } = hero(); expect(A.nextSteps(p, c).map((s) => s.kind)).toEqual(['region', 'ability', 'building']); beat(p, c, 'woods'); expect(A.nextSteps(p, c)[0]).toMatchObject({ kind: 'region', text: 'Öffnet sich ab Level 4.' });
    for (const r in p.resources) p.resources[r as 'gold'] = 1e6; expect(A.nextSteps(p, c)[2]!.text).toBe('Du hast alles für den Ausbau.'); p.resources.gold = 0; expect(A.nextSteps(p, c)[2]!.text).toMatch(/^Es fehlt noch: .*Gold/);
    const top = hero({ level: 30 }); for (const b of BUILDING_IDS) top.p.hub.buildings[b] = 3; for (const r of EXPEDITION_REGIONS) top.p.story.bosses[Regions.get(r).boss!] = 'eclipse'; top.p.story.unlockedRegions = [...EXPEDITION_REGIONS]; top.p.story.climb = { best: 10 }; /* Etappen: Türen, Jagdbrett, Schmiede und Morgenaufgaben sind auch erledigt */ for (const f of ['talk_guest_lodge', 'talk_jorid_done', ...DOOR_IDS.map((d) => `door_${d}`), ...CAPTAIN_IDS.map((i) => `hunt_${i}`), ...SMITH_IDS.map((s) => `boss_${s}`), ...EARLY_REGIONS.map(earlyFlag)]) top.p.story.flags[f] = 1; top.p.story.unlockedDifficulties = ['wanderer', 'veteran', 'nightmare', 'eclipse']; top.c.unlockedAbilities = A.learnables(top.c).map((l) => l.id); expect(A.nextSteps(top.p, top.c)).toEqual([]);
    expect(A.nextSteps(newProfile(), top.c)[0]!.kind).toBe('region');
  });
});

describe('Laufbahn', () => {
  const run = (cls: Career['cls']) => tempo({ cls, seed: 1, runs: 60 });
  it.each(CLASSES)('%s: belohnt früh, streckt danach und bleibt in Bewegung', (cls) => {
    const r = run(cls), at = (k: string) => r.first[k] ?? Infinity, n = (h: number) => r.log.filter((l) => l.h <= h).length;
    expect(at('L2')).toBeLessThan(0.5); expect(at('B1')).toBeLessThan(0.7); expect(at('B3')).toBeLessThan(1.5);
    const heart = at('eclipse_heart:wanderer'); expect(n(heart)).toBeGreaterThanOrEqual(11); expect(n(heart)).toBeLessThanOrEqual(22); // zuvor 5 bis 6 Expeditionen
    expect(at('L30')).toBeGreaterThan(heart * 2); expect(at('Vollausbau')).toBeGreaterThan(heart * 2);
    // Gebiete kommen einzeln, höchstens eine Handvoll Expeditionen auseinander
    const gates = STORY_REGIONS.map((x) => n(at(`auf:${x}`))); for (let i = 1; i < gates.length; i++) { expect(gates[i]! - gates[i - 1]!).toBeGreaterThanOrEqual(2); expect(gates[i]! - gates[i - 1]!).toBeLessThanOrEqual(7); }
    // bis zum Höchstlevel bringt jede gewonnene Expedition etwas: Aufstieg, Ausbau, Rang, Fähigkeit, besseren Fund oder Schmiedestufe
    for (const l of r.log.filter((x) => x.win && x.from < 30)) expect(l.level > l.from || l.built + l.ranks + l.learned + l.better + l.forged > 0, `Expedition ${l.n}`).toBe(true);
  }, 120_000);
});
