/** Balance über simulierte Spielverläufe im neuen Tempo (`CHAPTERS_LIVE`); die bisherige Stellung prüft meta.balance.test.ts. Mit `BALANCE=1` erscheint der vollständige Verlauf je Klasse in der Ausgabe. */
import { REGION_GATE } from '../src/data/regions';
import { afterAll, describe, expect, it } from 'vitest';
import { CLASS_IDS, STORY_REGIONS, type ClassId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import * as A from '../src/meta/actions';
import { type RunLog, beaten, career, edge, table } from './meta.sim';

usePace(true); // die neue Stellung, siehe CHAPTERS_LIVE

/** Seit dem langsameren Tempo (docs/FORTSCHRITT.md) dauert der Weg mehr als doppelt so lange: 90 statt 40 Expeditionen, die Grenzen sind mitgezogen. Der Aufstieg danach darf etwas leichter sein: Mit der gleichmäßigen Kurve kommt man höher gelevelt dort an. */
const RUNS = 90, cache = new Map<ClassId, ReturnType<typeof career>[]>();
const careers = (cls: ClassId) => { let r = cache.get(cls); if (!r) cache.set(cls, (r = [1, 2].map((seed) => career({ cls, seed, runs: RUNS, story: true })))); return r; };
const avg = (l: RunLog[], f: (x: RunLog) => number) => l.reduce((s, x) => s + f(x), 0) / Math.max(1, l.length);
afterAll(() => { if (process.env.BALANCE) for (const cls of CLASS_IDS) console.log(`\n${cls}\n${table(careers(cls)[0]!.log)}`); });

describe.each(CLASS_IDS)('Spielverlauf %s', (cls) => {
  it('erreicht Level 30 in angemessener Zeit und ohne Sprünge', () => {
    for (const { log } of careers(cls)) { const at = log.find((l) => l.level >= 30)?.n ?? 99; expect(at).toBeGreaterThanOrEqual(40); expect(at).toBeLessThanOrEqual(75); expect(log[0]!.summary.levelsGained).toBeGreaterThanOrEqual(1); expect(Math.max(...log.map((l) => l.summary.levelsGained))).toBeLessThanOrEqual(2); for (const l of log.filter((x) => x.win && x.level < 26)) expect(l.summary.xpGained / A.xpForLevel(l.level), `Expedition ${l.n}`).toBeGreaterThan(0.25); }
  });
  it('schließt die Geschichte ab und öffnet alle Grade', () => { for (const { p } of careers(cls)) { expect(beaten(p)).toBe(5); expect(p.story.unlockedDifficulties).toHaveLength(4); expect(p.story.unlockedRegions).toHaveLength(STORY_REGIONS.length + Object.values(REGION_GATE).filter((g) => g === 'eclipse_heart').length) /* dazu die Nebengebiete nach dem Herz der Eclipse */; } });
  it('bleibt gefordert: weder erdrückend noch belanglos', () => { // Je Gebiet gibt es jetzt mehrere Expeditionen: Der Maßstab gilt für die erste, Wiederholungen dürfen leichter sein.
    for (const { log } of careers(cls)) { const again = log.filter((l) => l.difficulty === 'wanderer'), story = again.filter((l, i) => again.findIndex((x) => x.region === l.region) === i), climb = log.filter((l) => l.difficulty !== 'wanderer' && l.level < 30); expect(avg(story, (l) => l.damage)).toBeGreaterThan(0.9); expect(avg(story, (l) => l.damage)).toBeLessThan(1.6); expect(Math.max(...again.map((l) => l.damage))).toBeLessThan(2.6); expect(avg(climb, (l) => l.damage)).toBeGreaterThan(0.65); expect(avg(climb, (l) => l.damage)).toBeLessThan(1.45); }
  });
  it('macht im Endspiel weiter stärker, ohne auszuufern', () => { for (const { p, c, log } of careers(cls)) { const e = edge(p, c, 'citadel', 'eclipse'), then = log.find((l) => l.level >= 30 && l.region === 'citadel' && l.difficulty === 'eclipse')!; expect(e.damage).toBeGreaterThan(Math.min(then.damage * 1.1, 1.3)); expect(e.damage).toBeLessThan(2.6); expect(e.toughness).toBeGreaterThan(0.8); expect(e.toughness).toBeLessThan(2.8); } });
  it('streckt den Ausbau der Basis und lässt immer etwas zu kaufen', () => { for (const { log } of careers(cls)) { expect(log[1]!.buildings).toBeLessThanOrEqual(4); expect(log[7]!.buildings).toBeGreaterThanOrEqual(6); expect(log.find((l) => l.buildings === 18)?.n ?? 99).toBeGreaterThan(30); expect(log.at(-1)!.buildings).toBeGreaterThanOrEqual(16); } });
  it('verteilt Legendäres selten, aber verlässlich', () => { for (const { p, log } of careers(cls)) { const found = log.map((l) => l.summary.itemsKept.filter((i) => i.rarity === 'legendary').length); const early = found.slice(0, 11).reduce((a, b) => a + b, 0), all = found.reduce((a, b) => a + b, 0); expect(early).toBeLessThanOrEqual(5); expect(found.slice(0, 12).some((n) => n > 0)).toBe(true); expect(all / RUNS).toBeGreaterThan(0.25); expect(all / RUNS).toBeLessThan(1.4); expect(p.story.goals).toContain('g_legend'); } });
});
it('hält die Klassen im Endspiel beieinander', () => { const d = CLASS_IDS.map((cls) => careers(cls).reduce((s, r) => s + edge(r.p, r.c, 'citadel', 'eclipse').damage, 0) / 2); expect(Math.max(...d) / Math.min(...d)).toBeLessThan(1.9); });
