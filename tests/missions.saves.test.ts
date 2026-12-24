/**
 * Spielstände und halb gespielte Läufe aus Fassung 44, als Aufträge noch auf geteilten Ausschnitten liefen (docs/MISSIONEN.md, Regel 10).
 * `staende/fassung44.json` hat der Code von Fassung 44 erzeugt: drei Stände mitten in einem Auftrag auf alten Schauplätzen.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/world/generator';
import './helpers';
import type { ProfileSave } from '../src/contracts/meta';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { usePace } from '../src/data/pace';
import * as A from '../src/meta/actions';
import { chapterView } from '../src/meta/chapters';
import { openRunRule } from '../src/meta/run';
import { repairProfile } from '../src/meta/saving/repair';
import { buildSetup } from '../src/meta/setup';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { generateLevel } from '../src/sim/world/generator';
import { isSection, SITES } from '../src/sim/world/gen/sites';
import { MISSIONS } from './missions.rules';
import { spec } from './helpers';
import { playRun } from './world.bot';

usePace(true);
const saves = JSON.parse(readFileSync(new URL('./staende/fassung44.json', import.meta.url), 'utf8')) as { profile: ProfileSave; quest: QuestSpec }[];
describe('Stände aus Fassung 44', () => {
  it.each(saves.map((s) => [`${s.quest.id} auf ${s.quest.site}`, s] as const))('%s: nichts geht verloren, der Lauf wird abgerechnet', (_name, { profile: old, quest }) => {
    const { profile: p, issues } = repairProfile(structuredClone(old)), c = p.characters[0]!, run = p.openRun!; expect(issues).toEqual([]); const bare = (l: unknown) => JSON.parse(JSON.stringify(l, (k, v) => (k === 'xpCurve' ? undefined : v))); /* die Tests schalten alle Etappen ein und damit Kurve 3, bis Level 26 gleich Kurve 2 */ expect(bare(p.characters)).toEqual(bare(old.characters)); expect(p.resources).toEqual(old.resources); expect(p.story.chapters).toEqual(old.story.chapters);
    expect(run.loot).toEqual(old.openRun!.loot); expect([run.quest!.id, run.quest!.site, run.quest!.done]).toEqual([quest.id, quest.site, old.openRun!.quest!.done]); expect(openRunRule(p, null)).toBe('book');
    const xp = c.xp, level = c.level, n = p.story.chapters?.woods?.log.length ?? 0, sum = A.applyRunResult(p, c, run as unknown as RunState, run.loot, false); expect(sum.itemsKept).toHaveLength(run.loot.items.length); expect(c.level > level || c.xp > xp).toBe(true); expect(p.story.chapters!.woods!.log.length).toBe(n + 1);
    // Weiter geht es auf den neuen Karten
    for (const o of chapterView(p, 'woods')!.offers) expect(o.spec.site).toBe(`q_${o.spec.id}`);
  });
  it('ein beim Umstieg noch laufender Auftrag lässt sich auf dem alten Schauplatz zu Ende spielen', { timeout: 120_000 }, () => {
    for (const { profile, quest } of saves) { const { profile: p } = repairProfile(structuredClone(profile)), r = playRun({ region: p.openRun!.regionId, seed: p.openRun!.seed, setups: [buildSetup(p, p.characters[0]!)], quest, maxMin: 25 }); expect(r.stuck, quest.id).toBe(''); expect(r.phase, quest.id).toBe('victory'); }
  });
  it('jeder alte Schauplatz lässt sich noch bauen, alle Ziele sind erreichbar', () => {
    const old = SITES.filter((s) => !isSection(s)); expect(old.length).toBeGreaterThan(40);
    for (const s of old) { const m = MISSIONS.find((o) => o.site.region === s.region && (o.rank === 'boss') === !s.marks.length)!, map = generateLevel({ ...spec(s.region, 7), quest: { id: m.id, kind: m.text.kind, step: 'free', stage: 0, level: m.level, site: s.id } }), seen = flood(walkMask(map, 0.55), map.w, map.spawn.x, map.spawn.z); for (const i of map.interactables) if (!i.data?.trail) expect(reached(seen, map.w, i.x, i.z, i.radius + 1.2), `${s.id} ${i.kind}`).toBe(true); }
  });
});
