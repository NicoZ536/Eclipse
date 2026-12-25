/** Lohn und Härte der Etappen nach Kapitel 5: erster Sieg, gezielter Fund am Ziel, Gegner. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chainDone, hero, loot, runState } from './meta.helpers';
import { spec } from './helpers';
import { CLASS_IDS, SMITH_IDS, type RegionId } from '../src/contracts/ids';
import type { ItemInstance } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { SETS } from '../src/data/legendaries';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { CHAPTERS } from '../src/data/chapters';
import { chapterView } from '../src/meta/chapters';
import { usePace, xpForLevel } from '../src/data/pace';
import { GRIT, GUARD_FLOOR, STAGE_FIRST_XP } from '../src/data/stages';
import * as A from '../src/meta/actions';
import { rollChest } from '../src/sim/loot';
import { Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { buildSetup } from '../src/meta/setup';

beforeAll(() => usePace(true)); afterAll(() => usePace());
const from = (i: ItemInstance) => (i.setId ? SETS.find((s) => s.id === i.setId)?.from : LEGENDARIES.find((l) => l.id === i.legendary?.id)?.from), BOSSED = (Object.keys(GRIT) as RegionId[]).filter((r) => Regions.get(r).boss);

describe('Erster Sieg', () => {
  it.each(BOSSED)('%s: ein Einzelstück oder Set-Teil, das es nur dort gibt, für jede Klasse, und Erfahrung dazu; beim zweiten Mal nicht mehr', (region) => {
    const boss = Regions.get(region).boss!; for (const cls of CLASS_IDS) {
      const { p, c } = hero({ level: 29, cls }), ch = CHAPTERS[region], /* mit eigenem Kapitel zählt der erste Sieg am Ende des Kapitels */ quest = ch ? (p.story.unlockedRegions.push(region), (p.story.chapters ??= {})[region] = { stage: ch.stages.length, free: 0, have: 0, fails: 0, n: 0, log: [] }, { ...chapterView(p, region)!.offers[0]!.spec, done: 1, need: 1, complete: true, marks: [], what: '' }) : undefined,
        go = () => A.applyRunResult(p, c, { ...runState({ region, difficulty: 'wanderer', cleared: 9, time: 900 }), ...(quest ? { quest, bossDown: true } : {}) }, loot(), true), a = go(), it = a.itemsKept.filter((i) => i.rarity === 'legendary');
      expect(it).toHaveLength(1); expect([region, boss]).toContain(from(it[0]!)); expect(it[0]!.itemLevel).toBeLessThanOrEqual(Math.max(29, Regions.get(region).level) + 1); expect(a.xpGained).toBe(Math.round(xpForLevel(29) * STAGE_FIRST_XP)); const b = go(); expect(b.itemsKept).toEqual([]); expect(b.xpGained).toBe(0);
    }
  });
  it('die Bosse der Kapitel geben auf freier Expedition dasselbe wie bisher', () => { const { p, c } = hero({ level: 21 }); p.story.bosses[Regions.get('citadel').boss!] = 'wanderer'; /* Kapitel geschafft, erster Sieg im nächsten Grad */ const a = A.applyRunResult(p, c, runState({ region: 'citadel', difficulty: 'veteran', cleared: 9, time: 900 }), loot(), true); expect(a.itemsKept.map((i) => i.rarity)).toEqual(['epic']); expect(a.xpGained).toBe(0); });
  it('die Kette zählt mit dem ersten Sieg über beide Schmiede, genau einmal und auch nach einer Niederlage', () => {
    const { p, c } = hero({ level: 29 }); chainDone(p, false); const climb = { height: 7, burdens: [], rest: false, smiths: 1 } as never, go = (win: boolean) => A.applyRunResult(p, c, { ...runState({ region: 'skychain', difficulty: 'wanderer', cleared: 7, time: 400 }), climb }, loot(), win);
    p.story.flags[`boss_${SMITH_IDS[0]}`] = 1; expect(go(true).itemsKept).toEqual([]); p.story.flags[`boss_${SMITH_IDS[1]}`] = 1; const a = go(false); expect(a.itemsKept.map((i) => i.rarity)).toEqual(['legendary']); expect(a.xpGained).toBeGreaterThan(0); expect(go(true).itemsKept).toEqual([]);
  });
});

describe('Truhe am Ziel', () => {
  const chest = (region: RegionId, seed: number, difficulty: 'wanderer' | 'nightmare' = 'wanderer') => { const w = new World({ ...spec(region, 3), difficulty }), { p, c } = hero({ level: 30 }), s = buildSetup(p, c); s.wants = { ...s.wants!, slot: 'helm' }; const a = w.addPlayer(s); w.rng = new Rng(seed); w.state.pickups = []; rollChest(w, a.id, 4, a.x, a.z); return w.state.pickups.find((k) => k.item)!.item!; };
  it('passt nach Kapitel 5 an den schwächsten Platz und ist mindestens episch; schwerere Grade bringen öfter Besonderes', () => {
    const count = (d: 'wanderer' | 'nightmare') => { let n = 0; for (let s = 1; s <= 60; s++) { const i = chest('mistsea', s, d); expect(i.slot).toBe('helm'); expect(['epic', 'legendary', 'mythic']).toContain(i.rarity); if (i.rarity !== 'epic') { n++; expect(i.legendary || i.setId || i.rarity === 'mythic', 'hat eine Wirkung oder ist mythisch').toBeTruthy(); } } return n; };
    const easy = count('wanderer'), hard = count('nightmare'); expect(easy).toBeGreaterThan(18); expect(easy).toBeLessThan(48); expect(hard).toBeGreaterThan(easy);
  }, 60_000);
  it('in den Gebieten der Kapitel bleibt der Platz Zufall', () => { const slots = new Set(Array.from({ length: 20 }, (_, s) => chest('citadel', s + 1).slot)); expect(slots.size).toBeGreaterThan(3); });
});

it('Gegner tragen die Härte ihres Gebiets, die der Kapitel nicht', () => {
  const body = (region: RegionId) => { const w = new World(spec(region, 3)); w.mem.level = 29; const e = w.spawnEnemy('lost', w.map.spawn.x, w.map.spawn.z); return e.stats; };
  const plain = body('citadel'); for (const r of Object.keys(GRIT) as RegionId[]) { const s = body(r), g = GRIT[r]!; expect(s.maxHp / plain.maxHp, r).toBeCloseTo(g.hp, 1); expect(s.power / plain.power, r).toBeCloseTo(g.power, 1); } expect(GRIT.citadel).toBeUndefined();
});
it('nach einer Niederlage dort sind sie bis zum nächsten Sieg schwächer, und das wird gesagt', () => {
  const { p, c } = hero({ level: 29 }), lose = (win: boolean) => A.applyRunResult(p, c, runState({ region: 'mistsea', difficulty: 'wanderer', cleared: 4, time: 400 }), loot({ xp: 10 }), win), body = () => { const w = new World(spec('mistsea', 3)); w.addPlayer(buildSetup(p, c)); w.mem.level = 29; const e = w.spawnEnemy('lost', w.map.spawn.x, w.map.spawn.z), hp = e.stats.maxHp, told: string[] = []; w.removeActor(e.id); for (let i = 0; i < 120; i++) { w.step(); for (const x of w.drain()) if (x.type === 'toast') told.push(x.text); } return { hp, told: told.some((t) => t.includes('zu schwer')) }; };
  const full = body(); lose(false); const eased = body(); expect(Object.keys(p.story.flags).some((f) => f.startsWith('ease_')), 'wird nicht gespeichert').toBe(false); lose(true); const again = body(), g = GRIT.mistsea!;
  expect([full.told, eased.told, again.told]).toEqual([false, true, false]); expect(eased.hp / full.hp).toBeCloseTo((1 + (g.hp - 1) / 2) / g.hp, 1); expect(again.hp).toBe(full.hp);
});
it('Wärter hinter Türen halten auf Wanderer eine Mindesthärte, ab Albtraum gilt der Grad allein', () => {
  const body = (difficulty: 'wanderer' | 'nightmare', door: boolean) => { const w = new World({ ...spec('woods', 3), difficulty }); w.mem.level = 25; if (door) w.mem.door = {}; const e = w.spawnEnemy('mill_warden', w.map.spawn.x, w.map.spawn.z); return e.stats; };
  const free = body('wanderer', false), kept = body('wanderer', true); expect(kept.maxHp / free.maxHp).toBeCloseTo(GUARD_FLOOR.hp, 2); expect(kept.power / free.power).toBeCloseTo(GUARD_FLOOR.power, 2); expect(body('nightmare', true)).toEqual(body('nightmare', false));
});
